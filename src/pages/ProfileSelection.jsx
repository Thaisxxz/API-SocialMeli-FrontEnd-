import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProfilesByUser, createProfile } from '../services/api';

function ProfileSelection() {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Ao montar a tela, pegue o user_data do localStorage
      const userDataStr = localStorage.getItem('user_data');
      
      if (!userDataStr) {
        setError('Usuário não autenticado. Faça login para continuar.');
        setIsLoading(false);
        return;
      }

      const userData = JSON.parse(userDataStr);
      
      if (!userData || !userData.id) {
        setError('Dados do usuário inválidos. Faça login novamente.');
        setIsLoading(false);
        return;
      }

      setUserId(userData.id);

      // 2. Faça um GET em /profiles/user/{user_id} para listar os perfis existentes
      const response = await getProfilesByUser(userData.id);
      setProfiles(response.data || []);

    } catch (err) {
      console.error('Erro ao carregar perfis:', err);
      
      if (err.response?.status === 401) {
        localStorage.removeItem('user_data');
        navigate('/login');
      } else if (err.response?.data) {
        const errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || 'Erro ao carregar perfis';
        setError(errorMessage);
      } else {
        setError('Erro ao carregar perfis. Tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateProfile = async (type) => {
    if (!userId) return;

    setIsCreating(true);
    setError(null);

    try {
      const profileData = {
        type: type, // 'BUYER' ou 'SELLER'
        user_Id: userId,
      };

      await createProfile(profileData);
      
      // Após o sucesso do POST, recarregue a lista de perfis
      await loadProfiles();
    } catch (err) {
      console.error('Erro ao criar perfil:', err);
      
      if (err.response?.data) {
        const errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || 'Erro ao criar perfil';
        setError(errorMessage);
      } else {
        setError('Erro ao criar perfil. Tente novamente.');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleAccessProfile = (profile) => {
    // 1. Salve o objeto do perfil escolhido no localStorage com a chave 'current_profile'
    localStorage.setItem('current_profile', JSON.stringify(profile));
    
    // Dispara evento customizado para atualizar o menu
    window.dispatchEvent(new Event('profileChanged'));
    
    // 2. Se for tipo BUYER, redirecione para /timeline
    if (profile.type === 'BUYER') {
      navigate('/timeline');
    } 
    // 3. Se for tipo SELLER, redirecione diretamente para o painel do vendedor
    else if (profile.type === 'SELLER') {
      navigate('/painel-vendedor');
    }
  };

  const getProfileTypeLabel = (type) => {
    return type === 'BUYER' ? 'Comprador' : 'Vendedor';
  };

  const getProfileTypeDescription = (type) => {
    return type === 'BUYER' 
      ? 'Compre produtos e siga vendedores' 
      : 'Venda produtos e gerencie seu catálogo';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Carregando perfis...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error && !userId) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="rounded-md bg-red-50 p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // CASO 1: O usuário NÃO tenha perfis (lista vazia)
  if (profiles.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Bem-vindo! Para começar, crie seu perfil
            </h1>
            <p className="text-gray-600">
              Escolha o tipo de perfil que deseja criar
            </p>
          </div>

          {error && (
            <div className="mb-6 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Botão Quero Comprar */}
            <button
              onClick={() => handleCreateProfile('BUYER')}
              disabled={isCreating}
              className="bg-white rounded-3xl shadow-2xl shadow-brandPurple/30 p-8 hover:-translate-y-1 transition text-left disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-brandPurple" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Quero Comprar
                </h2>
                <p className="text-gray-600 mb-4">
                  Compre produtos e siga vendedores para ver suas ofertas
                </p>
                {isCreating && (
                  <p className="text-sm text-brandPurple">Criando perfil...</p>
                )}
              </div>
            </button>

            {/* Botão Quero Vender */}
            <button
              onClick={() => handleCreateProfile('SELLER')}
              disabled={isCreating}
              className="bg-white rounded-3xl shadow-2xl shadow-brandPurple/30 p-8 hover:-translate-y-1 transition text-left disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 w-16 h-16 bg-brandYellow/20 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-brandPurple" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Quero Vender
                </h2>
                <p className="text-gray-600 mb-4">
                  Venda produtos e gerencie seu catálogo de ofertas
                </p>
                {isCreating && (
                  <p className="text-sm text-brandPurple">Criando perfil...</p>
                )}
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Verifica quais tipos de perfil o usuário já tem
  const hasBuyerProfile = profiles.some(p => p.type === 'BUYER');
  const hasSellerProfile = profiles.some(p => p.type === 'SELLER');

  // CASO 2: O usuário JÁ tem perfis
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Selecione um Perfil
          </h1>
          <p className="text-gray-600">
            Escolha o perfil que deseja acessar ou crie um novo tipo de perfil
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-md bg-red-50 p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <div className="space-y-4 mb-6">
          {profiles.map((profile) => (
            <article
              key={profile.id}
              className="bg-white rounded-3xl shadow-2xl shadow-brandPurple/30 p-6 hover:-translate-y-1 transition"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">
                    Perfil {getProfileTypeLabel(profile.type)}
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    {getProfileTypeDescription(profile.type)}
                  </p>
                  {profile.nickname && (
                    <p className="text-xs text-gray-500">
                      @{profile.nickname}
                    </p>
                  )}
                  {profile.active !== undefined && (
                    <span className={`inline-block mt-2 px-2 py-1 text-xs font-medium rounded ${
                      profile.active 
                        ? 'bg-brandYellow/20 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {profile.active ? 'Ativo' : 'Inativo'}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleAccessProfile(profile)}
                  className="ml-4 px-6 py-2.5 border border-transparent rounded-full shadow-lg shadow-brandPurple/50 text-sm font-semibold text-white bg-brandPurple hover:bg-brandPurpleDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple transition hover:-translate-y-0.5 hover:shadow-xl"
                >
                  Acessar
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Oferece criar o outro tipo de perfil se não tiver */}
        {(!hasBuyerProfile || !hasSellerProfile) && (
          <div className="mt-8 p-6 bg-purple-50 border border-purple-200 rounded-lg">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">
              Quer ter mais opções?
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Você pode ter ambos os tipos de perfil! Crie um perfil adicional para ter acesso a todas as funcionalidades.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {!hasBuyerProfile && (
                <button
                  onClick={() => handleCreateProfile('BUYER')}
                  disabled={isCreating}
                  className="bg-white rounded-3xl shadow-2xl shadow-brandPurple/30 p-4 hover:-translate-y-1 transition text-left disabled:opacity-50 disabled:cursor-not-allowed border-2 border-purple-200"
                >
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                      <svg className="w-6 h-6 text-brandPurple" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Criar Perfil Comprador</h3>
                      <p className="text-xs text-gray-600">Compre produtos e siga vendedores</p>
                    </div>
                  </div>
                </button>
              )}
              {!hasSellerProfile && (
                <button
                  onClick={() => handleCreateProfile('SELLER')}
                  disabled={isCreating}
                  className="bg-white rounded-3xl shadow-2xl shadow-brandPurple/30 p-4 hover:-translate-y-1 transition text-left disabled:opacity-50 disabled:cursor-not-allowed border-2 border-brandYellow/30"
                >
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-brandYellow/20 rounded-full flex items-center justify-center mr-3">
                      <svg className="w-6 h-6 text-brandPurple" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Criar Perfil Vendedor</h3>
                      <p className="text-xs text-gray-600">Venda produtos e gerencie seu catálogo</p>
                    </div>
                  </div>
                </button>
              )}
            </div>
            {isCreating && (
              <p className="mt-4 text-sm text-brandPurple text-center">Criando perfil...</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProfileSelection;

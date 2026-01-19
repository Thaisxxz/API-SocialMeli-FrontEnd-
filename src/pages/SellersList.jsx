import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProfilesByType, isFollowing, follow, unfollow } from '../services/api';

function SellersList() {
  const navigate = useNavigate();
  const [sellers, setSellers] = useState([]);
  const [followingStatus, setFollowingStatus] = useState({}); // { sellerId: boolean }
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingStatus, setIsLoadingStatus] = useState({}); // { sellerId: boolean }
  const [error, setError] = useState(null);
  const [currentProfile, setCurrentProfile] = useState(null);

  useEffect(() => {
    loadSellers();
  }, []);

  const loadSellers = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Verifica se o perfil atual é BUYER
      const profileStr = localStorage.getItem('current_profile');
      
      if (!profileStr) {
        navigate('/selecao-perfil');
        return;
      }

      const profile = JSON.parse(profileStr);
      setCurrentProfile(profile);

      // Regra de Negócio: Esta tela é exclusiva para perfis do tipo BUYER
      if (profile.type !== 'BUYER') {
        // Se um SELLER tentar entrar, redirecione para o painel do vendedor
        navigate('/painel-vendedor');
        return;
      }

      // 1. Use a rota GET /profiles/type/SELLER para listar todos os vendedores
      const response = await getProfilesByType('SELLER');
      const sellersList = response.data || [];

      // Verifica o status de seguimento para cada vendedor
      const statusMap = await checkFollowingStatus(sellersList, profile.id);
      
      // Filtra a lista para mostrar apenas vendedores não seguidos
      const notFollowingSellers = sellersList.filter(seller => !statusMap[seller.id]);
      setSellers(notFollowingSellers);

    } catch (err) {
      console.error('Erro ao carregar vendedores:', err);
      
      if (err.response?.status === 401) {
        localStorage.removeItem('user_data');
        localStorage.removeItem('current_profile');
        navigate('/login');
      } else if (err.response?.data) {
        const errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || 'Erro ao carregar vendedores';
        setError(errorMessage);
      } else {
        setError('Erro ao carregar vendedores. Tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const checkFollowingStatus = async (sellersList, buyerProfileId) => {
    const statusMap = {};
    
    // Verifica o status de seguimento para cada vendedor
    for (const seller of sellersList) {
      try {
        const response = await isFollowing(buyerProfileId, seller.id);
        statusMap[seller.id] = response.data === true;
      } catch (err) {
        // Se der erro (ex: 404), assume que não está seguindo
        statusMap[seller.id] = false;
      }
    }
    
    setFollowingStatus(statusMap);
    return statusMap;
  };

  const handleFollowToggle = async (sellerId) => {
    if (!currentProfile || currentProfile.type !== 'BUYER') {
      return;
    }

    setIsLoadingStatus(prev => ({ ...prev, [sellerId]: true }));

    try {
      const buyerProfileId = currentProfile.id;
      const isCurrentlyFollowing = followingStatus[sellerId];

      if (isCurrentlyFollowing) {
        // Deixar de seguir
        await unfollow(buyerProfileId, sellerId);
        setFollowingStatus(prev => ({ ...prev, [sellerId]: false }));
        // Dispara evento para atualizar contagem na Timeline
        window.dispatchEvent(new Event('followingChanged'));
      } else {
        // Seguir
        // 3. Ao clicar, chame a rota POST /followers/{buyerProfileId}/following/{sellerProfileId}
        await follow(buyerProfileId, sellerId);
        setFollowingStatus(prev => ({ ...prev, [sellerId]: true }));
        
        // Remove o vendedor da lista de "Descobrir Vendedores"
        setSellers(prev => prev.filter(seller => seller.id !== sellerId));
        
        // Dispara evento para atualizar contagem na Timeline
        window.dispatchEvent(new Event('followingChanged'));
      }
    } catch (err) {
      console.error('Erro ao alterar status de seguimento:', err);
      
      if (err.response?.data) {
        const errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || 'Erro ao alterar status de seguimento';
        alert(errorMessage);
      } else {
        alert('Erro ao alterar status de seguimento. Tente novamente.');
      }
    } finally {
      setIsLoadingStatus(prev => ({ ...prev, [sellerId]: false }));
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Carregando vendedores...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="rounded-md bg-red-50 p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Descobrir Vendedores</h1>
            <p className="mt-2 text-sm text-gray-200">
              Encontre novos vendedores para seguir e ver seus produtos e ofertas
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/timeline')}
            className="px-6 py-2.5 border border-white border-opacity-30 rounded-full shadow-lg shadow-white/20 text-sm font-semibold text-white bg-white bg-opacity-10 hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition hover:-translate-y-0.5 cursor-pointer"
          >
            Voltar para Timeline
          </button>
        </div>

        {sellers.length === 0 ? (
          <div className="bg-white bg-opacity-10 rounded-lg shadow-md p-8 text-center backdrop-blur-sm">
            <div className="w-20 h-20 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">
              Você já está seguindo todos os vendedores disponíveis!
            </h3>
            <p className="text-gray-200">
              Não há novos vendedores para descobrir no momento.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sellers.map((seller) => {
              const isFollowingSeller = followingStatus[seller.id] || false;
              const isLoadingSeller = isLoadingStatus[seller.id] || false;

              return (
                <div
                  key={seller.id}
                  className="bg-white bg-opacity-10 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow backdrop-blur-sm"
                >
                  <div className="p-6">
                    <div className="flex items-center mb-4">
                      <div className="flex-shrink-0">
                        <div className="h-12 w-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center text-white font-semibold text-lg">
                          {seller.nickname ? seller.nickname.charAt(0).toUpperCase() : 'V'}
                        </div>
                      </div>
                      <div className="ml-4 flex-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/vendedor/${seller.id}/posts`, { state: { from: 'discover' } })}
                          className="px-4 py-2 text-sm font-semibold text-white bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full transition hover:-translate-y-0.5 shadow-md cursor-pointer"
                        >
                          {seller.nickname || 'Vendedor'}
                        </button>
                        <p className="text-sm text-gray-200">
                          {seller.active ? 'Ativo' : 'Inativo'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => handleFollowToggle(seller.id)}
                        disabled={isLoadingSeller}
                        className={`w-full px-5 py-2.5 rounded-full text-sm font-semibold transition hover:-translate-y-0.5 shadow-lg cursor-pointer ${
                          isFollowingSeller
                            ? 'bg-gray-200 text-gray-700 hover:bg-gray-300 shadow-gray-200/40'
                            : 'bg-brandPurple text-white hover:bg-brandPurpleDark shadow-brandPurple/50'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {isLoadingSeller
                          ? 'Processando...'
                          : isFollowingSeller
                          ? 'Deixar de Seguir'
                          : 'Seguir'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default SellersList;

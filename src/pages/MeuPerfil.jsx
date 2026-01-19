import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { countFollowers, listFollowers, countFollowing, listFollowing } from '../services/api';

function MeuPerfil() {
  const navigate = useNavigate();
  const [currentProfile, setCurrentProfile] = useState(null);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [showFollowers, setShowFollowers] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingList, setIsLoadingList] = useState(false);

  useEffect(() => {
    const profileStr = localStorage.getItem('current_profile');
    
    if (!profileStr) {
      navigate('/selecao-perfil');
      return;
    }

    const profile = JSON.parse(profileStr);
    setCurrentProfile(profile);
    loadCounts(profile);
  }, [navigate]);

  const loadCounts = async (profile) => {
    setIsLoading(true);
    try {
      if (profile.type === 'SELLER') {
        // Para vendedor: carrega contagem de seguidores
        const response = await countFollowers(profile.id);
        setFollowersCount(response.data || 0);
      } else if (profile.type === 'BUYER') {
        // Para comprador: carrega contagem de seguindo
        const response = await countFollowing(profile.id);
        setFollowingCount(response.data || 0);
      }
    } catch (err) {
      console.error('Erro ao carregar contagens:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadFollowers = async () => {
    if (!currentProfile || currentProfile.type !== 'SELLER') return;

    setIsLoadingList(true);
    try {
      const response = await listFollowers(currentProfile.id);
      setFollowers(response.data || []);
      setShowFollowers(true);
    } catch (err) {
      console.error('Erro ao carregar seguidores:', err);
      alert('Erro ao carregar seguidores. Tente novamente.');
    } finally {
      setIsLoadingList(false);
    }
  };

  const loadFollowing = async () => {
    if (!currentProfile || currentProfile.type !== 'BUYER') return;

    setIsLoadingList(true);
    try {
      const response = await listFollowing(currentProfile.id);
      setFollowing(response.data || []);
      setShowFollowing(true);
    } catch (err) {
      console.error('Erro ao carregar seguindo:', err);
      alert('Erro ao carregar lista de seguindo. Tente novamente.');
    } finally {
      setIsLoadingList(false);
    }
  };

  if (!currentProfile) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Meu Perfil</h1>
            <p className="text-sm text-gray-600 mt-2">
              {currentProfile.type === 'SELLER' ? 'Perfil de Vendedor' : 'Perfil de Comprador'}
            </p>
          </div>
          {currentProfile.type === 'BUYER' && (
            <button
              type="button"
              onClick={() => navigate('/timeline')}
              className="px-6 py-2.5 border border-gray-300 rounded-full shadow-md shadow-gray-200/40 text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple transition hover:-translate-y-0.5 cursor-pointer"
            >
              Voltar para Timeline
            </button>
          )}
        </div>

        <div className="bg-white rounded-3xl shadow-2xl shadow-brandPurple/30 p-6">
          {/* Informações do perfil */}
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Informações do Perfil</h2>
            <div className="space-y-2">
              {currentProfile.nickname && (
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Nickname:</span> @{currentProfile.nickname}
                </p>
              )}
              <p className="text-sm text-gray-600">
                <span className="font-medium">Tipo:</span> {currentProfile.type === 'SELLER' ? 'Vendedor' : 'Comprador'}
              </p>
              {currentProfile.active !== undefined && (
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Status:</span>{' '}
                  <span className={`px-2 py-1 text-xs font-medium rounded ${
                    currentProfile.active 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {currentProfile.active ? 'Ativo' : 'Inativo'}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Card de Estatísticas - Seguidores/Seguindo */}
          {currentProfile.type === 'SELLER' && (
            <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg border border-purple-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-brandPurple rounded-full flex items-center justify-center mr-4">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total de Seguidores</p>
                    {isLoading ? (
                      <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                    ) : (
                      <p className="text-2xl font-bold text-brandPurple">{followersCount}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentProfile.type === 'BUYER' && (
            <div className="mb-6 p-4 bg-gradient-to-r from-yellow-50 to-yellow-100 rounded-lg border border-yellow-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-brandYellow rounded-full flex items-center justify-center mr-4">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Vendedores Seguindo</p>
                    {isLoading ? (
                      <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                    ) : (
                      <p className="text-2xl font-bold text-brandPurple">{followingCount}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Seção de Seguidores (para Vendedor) */}
          {currentProfile.type === 'SELLER' && (
            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Seguidores</h2>
                  {!isLoading && (
                    <p className="text-sm text-gray-600 mt-1">
                      Você tem <span className="font-bold text-brandPurple">{followersCount}</span> {followersCount === 1 ? 'seguidor' : 'seguidores'}
                    </p>
                  )}
                </div>
                <button
                  onClick={loadFollowers}
                  className="px-6 py-2.5 bg-brandPurple text-white rounded-full shadow-lg shadow-brandPurple/50 hover:bg-brandPurpleDark transition hover:-translate-y-0.5 hover:shadow-xl text-sm font-semibold flex items-center"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Ver Lista
                </button>
              </div>

              {showFollowers && (
                <div className="mt-4">
                  {isLoadingList ? (
                    <div className="text-center py-8">
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-brandPurple"></div>
                      <p className="mt-2 text-sm text-gray-600">Carregando seguidores...</p>
                    </div>
                  ) : followers.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">Você ainda não tem seguidores.</p>
                  ) : (
                    <div className="space-y-3">
                      {followers.map((follower) => (
                        <div
                          key={follower.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                              <span className="text-brandPurple font-semibold">
                                {follower.follower?.nickname?.charAt(0).toUpperCase() || 'U'}
                              </span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                @{follower.follower?.nickname || 'Usuário'}
                              </p>
                              {follower.followedAt && (
                                <p className="text-xs text-gray-500">
                                  Seguindo desde {new Date(follower.followedAt).toLocaleDateString('pt-BR')}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    onClick={() => setShowFollowers(false)}
                    className="mt-4 text-sm text-gray-600 hover:text-gray-900"
                  >
                    Fechar lista
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Seção de Seguindo (para Comprador) */}
          {currentProfile.type === 'BUYER' && (
            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Seguindo</h2>
                  {!isLoading && (
                    <p className="text-sm text-gray-600 mt-1">
                      Você está seguindo <span className="font-bold text-brandPurple">{followingCount}</span> {followingCount === 1 ? 'vendedor' : 'vendedores'}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={loadFollowing}
                  className="px-4 py-2 bg-brandPurple text-white rounded-lg hover:bg-brandPurpleDark transition-colors text-sm font-medium flex items-center cursor-pointer"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Ver Lista
                </button>
              </div>

              {showFollowing && (
                <div className="mt-4">
                  {isLoadingList ? (
                    <div className="text-center py-8">
                      <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-brandPurple"></div>
                      <p className="mt-2 text-sm text-gray-600">Carregando lista...</p>
                    </div>
                  ) : following.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">Você ainda não está seguindo ninguém.</p>
                  ) : (
                    <div className="space-y-3">
                      {following.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mr-3">
                              <span className="text-brandPurple font-semibold">
                                {item.seller?.nickname?.charAt(0).toUpperCase() || 'V'}
                              </span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                @{item.seller?.nickname || 'Vendedor'}
                              </p>
                              {item.followedAt && (
                                <p className="text-xs text-gray-500">
                                  Seguindo desde {new Date(item.followedAt).toLocaleDateString('pt-BR')}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    onClick={() => setShowFollowing(false)}
                    className="mt-4 text-sm text-gray-600 hover:text-gray-900"
                  >
                    Fechar lista
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MeuPerfil;

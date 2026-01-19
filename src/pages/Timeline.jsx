import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getTimeline, getProductById, countFollowing, listFollowing, getUserById, unfollow } from '../services/api';

function Timeline() {
  const navigate = useNavigate();
  const location = useLocation();
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [productPrices, setProductPrices] = useState({}); // { productId: price }
  const [currentProfile, setCurrentProfile] = useState(null);
  const [userData, setUserData] = useState(null);
  const [followingCount, setFollowingCount] = useState(0);
  const [showFollowingModal, setShowFollowingModal] = useState(false);
  const [followingList, setFollowingList] = useState([]);
  const [isLoadingFollowing, setIsLoadingFollowing] = useState(false);
  const [isUnfollowing, setIsUnfollowing] = useState({});
  const [sellerProfiles, setSellerProfiles] = useState({}); // { sellerProfileId: { nickname } }

  // Funções auxiliares
  const loadUserData = async (userId) => {
    try {
      const response = await getUserById(userId);
      setUserData(response.data);
    } catch (err) {
      console.error('Erro ao carregar dados do usuário:', err);
    }
  };

  const loadFollowingCount = async (profileId) => {
    try {
      const response = await countFollowing(profileId);
      setFollowingCount(response.data || 0);
    } catch (err) {
      console.error('Erro ao carregar contagem de seguindo:', err);
      setFollowingCount(0);
    }
  };

  const loadFollowingList = async () => {
    if (!currentProfile?.id) return;

    setIsLoadingFollowing(true);
    try {
      const response = await listFollowing(currentProfile.id);
      setFollowingList(response.data || []);
    } catch (err) {
      console.error('Erro ao carregar lista de seguindo:', err);
      setFollowingList([]);
    } finally {
      setIsLoadingFollowing(false);
    }
  };

  const handleOpenFollowingModal = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setShowFollowingModal(true);
    loadFollowingList();
  };

  const handleCloseFollowingModal = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setShowFollowingModal(false);
  };

  const handleUnfollow = async (sellerProfileId, sellerNickname) => {
    if (!currentProfile?.id) return;
    
    const confirmed = window.confirm(`Deseja deixar de seguir @${sellerNickname}?`);
    if (!confirmed) return;

    setIsUnfollowing(prev => ({ ...prev, [sellerProfileId]: true }));

    try {
      await unfollow(currentProfile.id, sellerProfileId);
      
      // Remove da lista local
      setFollowingList(prev => prev.filter(item => item.seller?.id !== sellerProfileId));
      
      // Atualiza contagem
      await loadFollowingCount(currentProfile.id);
      
      // Dispara evento para atualizar timeline se necessário
      window.dispatchEvent(new Event('followingChanged'));
    } catch (err) {
      console.error('Erro ao deixar de seguir:', err);
      alert('Erro ao deixar de seguir. Tente novamente.');
    } finally {
      setIsUnfollowing(prev => ({ ...prev, [sellerProfileId]: false }));
    }
  };

  useEffect(() => {
    loadTimeline();
  }, []);

  // Abre o modal de seguindo se necessário quando a página carregar
  useEffect(() => {
    if (location.state?.openFollowingModal && currentProfile?.id) {
      // Pequeno delay para garantir que o componente está renderizado
      const timer = setTimeout(() => {
        setShowFollowingModal(true);
        loadFollowingList();
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [location.state?.openFollowingModal, currentProfile?.id]);

  // Atualiza contagem quando seguir/deixar de seguir
  useEffect(() => {
    if (!currentProfile?.id) return;

    const handleFollowingChange = () => {
      // Atualiza apenas a contagem, sem recarregar toda a timeline
      loadFollowingCount(currentProfile.id);
    };

    window.addEventListener('followingChanged', handleFollowingChange);
    return () => {
      window.removeEventListener('followingChanged', handleFollowingChange);
    };
  }, [currentProfile]);

  const loadTimeline = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Ao invés de buscar os perfis na API, leia o objeto current_profile do localStorage
      const currentProfileStr = localStorage.getItem('current_profile');
      
      // 2. Se não existir perfil salvo no storage, redirecione o usuário de volta para /selecao-perfil
      if (!currentProfileStr) {
        navigate('/selecao-perfil');
        return;
      }

      const currentProfile = JSON.parse(currentProfileStr);
      setCurrentProfile(currentProfile);
      
      if (!currentProfile || !currentProfile.id) {
        navigate('/selecao-perfil');
        return;
      }

      // Verifica se o perfil é do tipo BUYER
      if (currentProfile.type !== 'BUYER') {
        setError('Esta página é apenas para perfis de comprador.');
        setIsLoading(false);
        return;
      }

      // 3. Use o id desse perfil recuperado do storage para fazer a chamada GET /posts/timeline/{id}
      const timelineResponse = await getTimeline(currentProfile.id);
      const postsData = timelineResponse.data || [];
      
      // Ordena posts: promoção primeiro (por data/hora), depois sem promoção (por data/hora)
      const sortedPosts = [...postsData].sort((a, b) => {
        // Primeiro separa por promoção
        if (a.isPromo && !b.isPromo) return -1; // a é promo, b não é -> a vem primeiro
        if (!a.isPromo && b.isPromo) return 1;  // a não é promo, b é -> b vem primeiro
        
        // Se ambos são promo ou ambos não são promo, ordena por data/hora (mais recente primeiro)
        const dateA = new Date(a.createdPostAt || a.createdAt || 0);
        const dateB = new Date(b.createdPostAt || b.createdAt || 0);
        return dateB - dateA; // Mais recente primeiro
      });
      
      setPosts(sortedPosts);

      // Busca os perfis dos vendedores para obter os nicknames
      const profilesMap = {};
      const uniqueSellerIds = [...new Set(sortedPosts.map(post => post.sellerProfileId || post.profileId).filter(Boolean))];
      
      await Promise.all(
        uniqueSellerIds.map(async (sellerId) => {
          try {
            const profileResponse = await getProfileById(sellerId);
            profilesMap[sellerId] = profileResponse.data;
          } catch (err) {
            console.error(`Erro ao buscar perfil do vendedor ${sellerId}:`, err);
          }
        })
      );
      
      setSellerProfiles(profilesMap);

      // Busca preços dos produtos para posts promocionais
      const pricesMap = {};
      await Promise.all(
        postsData
          .filter(post => post.isPromo && post.productId && post.discount)
          .map(async (post) => {
            try {
              const productResponse = await getProductById(post.productId);
              pricesMap[post.productId] = productResponse.data.price;
            } catch (err) {
              console.error(`Erro ao buscar preço do produto ${post.productId}:`, err);
            }
          })
      );
      setProductPrices(pricesMap);

      // Carrega dados do usuário e contagem de seguindo após carregar a timeline
      const userDataStr = localStorage.getItem('user_data');
      if (userDataStr) {
        try {
          const userData = JSON.parse(userDataStr);
          await Promise.all([
            loadUserData(userData.id),
            loadFollowingCount(currentProfile.id)
          ]);
        } catch (err) {
          console.error('Erro ao carregar dados do usuário ou contagem:', err);
        }
      }

    } catch (err) {
      console.error('Erro ao carregar timeline:', err);
      
      if (err.response?.status === 401) {
        localStorage.removeItem('user_data');
        localStorage.removeItem('current_profile');
        navigate('/login');
      } else if (err.response?.data) {
        const errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || 'Erro ao carregar timeline';
        setError(errorMessage);
      } else {
        setError('Erro ao carregar timeline. Tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Estado de loading
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Carregando timeline...</p>
          </div>
        </div>
      </div>
    );
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(price);
  };

  const calculateDiscountedPrice = (originalPrice, discount) => {
    if (!originalPrice || !discount) return null;
    return originalPrice * (1 - discount / 100);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Cabeçalho similar ao do vendedor */}
      <header className="bg-gradient-brand shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="h-12 w-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center text-white font-bold text-lg">
                  {userData?.nickname ? userData.nickname.charAt(0).toUpperCase() : currentProfile?.nickname?.charAt(0).toUpperCase() || 'C'}
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">
                  Timeline
                </h1>
                <div className="flex items-center gap-4 mt-1">
                  <p className="text-sm text-purple-100">
                    @{userData?.nickname || currentProfile?.nickname || 'Comprador'}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenFollowingModal}
              className="px-5 py-2.5 border border-white border-opacity-30 rounded-lg shadow-sm text-sm font-medium text-white bg-white bg-opacity-10 hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-all backdrop-blur-sm flex items-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span className="font-semibold">{followingCount}</span>
              <span>seguindo</span>
            </button>
          </div>
        </div>
      </header>

      <div className="py-4 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-600">
                Posts dos vendedores que você segue
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/vendedores')}
              className="px-4 py-2 bg-brandPurple text-white rounded-lg hover:bg-brandPurpleDark transition-colors text-sm font-medium cursor-pointer shadow-md hover:shadow-lg whitespace-nowrap"
            >
              Descobrir Vendedores
            </button>
          </div>

        {error && (
          <div className="mb-4 rounded-md bg-red-50 p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {posts.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <div className="max-w-md mx-auto">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Nenhum post encontrado
              </h3>
              <p className="text-gray-600 mb-6">
                Sua timeline está vazia. Comece a seguir vendedores para ver seus produtos e ofertas!
              </p>
              <button
                type="button"
                onClick={() => navigate('/vendedores')}
                className="px-6 py-3 bg-brandPurple text-white rounded-lg hover:bg-brandPurpleDark transition-colors font-medium shadow-md hover:shadow-lg cursor-pointer"
              >
                Descobrir Vendedores
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 sm:space-y-6">
            {posts.map((post) => {
              const originalPrice = productPrices[post.productId];
              const discountedPrice = post.isPromo && originalPrice && post.discount
                ? calculateDiscountedPrice(originalPrice, post.discount)
                : null;

              return (
                <article
                  key={post.id}
                  className="rounded-3xl bg-white overflow-hidden shadow-2xl shadow-brandPurple/30 transition hover:-translate-y-1"
                >
                  {/* Cabeçalho do post - estilo Instagram */}
                  <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between" style={{ backgroundColor: '#4B5563' }}>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-white bg-opacity-20 flex items-center justify-center text-white font-semibold text-sm">
                        {(() => {
                          const sellerId = post.sellerProfileId || post.profileId;
                          const sellerProfile = sellerId ? sellerProfiles[sellerId] : null;
                          const username = sellerProfile?.nickname || post.sellerNickname || post.sellerName;
                          return username ? username.charAt(0).toUpperCase() : 'V';
                        })()}
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            // Tenta usar sellerProfileId, se não existir, usa profileId
                            const sellerId = post.sellerProfileId || post.profileId;
                            if (sellerId) {
                              navigate(`/vendedor/${sellerId}/posts`, { state: { from: 'timeline' } });
                            }
                          }}
                          className="px-3 py-1.5 text-sm font-semibold text-white bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg transition-colors cursor-pointer"
                        >
                          {(() => {
                            const sellerId = post.sellerProfileId || post.profileId;
                            const sellerProfile = sellerId ? sellerProfiles[sellerId] : null;
                            return sellerProfile?.nickname || post.sellerNickname || post.sellerName || 'Vendedor';
                          })()}
                        </button>
                        {post.createdPostAt && (
                          <p className="text-xs text-gray-500">
                            {new Date(post.createdPostAt).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: 'short',
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                    {post.isPromo && (
                      <span className="px-2.5 py-1 text-xs font-semibold bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-full">
                        🔥 PROMO
                      </span>
                    )}
                  </div>

                  {/* Imagem do post - estilo Instagram (quadrada) */}
                  {post.imageUrl && (
                    <div className="w-full aspect-square bg-gray-100 overflow-hidden">
                      <img
                        src={post.imageUrl}
                        alt={post.title || 'Post'}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  {/* Conteúdo do post */}
                  <div className="px-4 py-3">
                    {/* Título e descrição */}
                    {post.title && (
                      <h2 className="text-base font-semibold text-gray-900 mb-2">
                        {post.title}
                      </h2>
                    )}

                    {post.description && (
                      <p className="text-sm text-gray-700 mb-3 whitespace-pre-wrap leading-relaxed">
                        {post.description}
                      </p>
                    )}

                    {/* Informações do produto */}
                    {post.productName && (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <p className="text-sm font-medium text-gray-900 mb-2">
                          {post.productName}
                        </p>
                        
                        {/* Preços - estilo "de: por:" */}
                        {post.isPromo && originalPrice && discountedPrice ? (
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="text-sm text-gray-500 line-through">
                              de: {formatPrice(originalPrice)}
                            </span>
                            <span className="text-xl font-bold text-red-600">
                              por: {formatPrice(discountedPrice)}
                            </span>
                            {post.discount && (
                              <span className="px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 rounded">
                                {post.discount}% OFF
                              </span>
                            )}
                          </div>
                        ) : originalPrice ? (
                          <p className="text-lg font-bold text-gray-900">
                            {formatPrice(originalPrice)}
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        </div>
      </div>

      {/* Modal de Vendedores Seguindo */}
      {showFollowingModal ? (
        <div 
          className="fixed inset-0 overflow-y-auto"
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0,
            backgroundColor: '#4B5563',
            zIndex: 9999
          }}
          onClick={handleCloseFollowingModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          {/* Modal */}
          <div 
            className="flex min-h-full items-center justify-center p-4 relative"
            style={{ 
              position: 'relative', 
              minHeight: '100vh',
              zIndex: 10000
            }}
          >
            <div 
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] overflow-hidden transform transition-all z-[10000]"
              style={{ position: 'relative', zIndex: 10000 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabeçalho do Modal */}
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
                <h2 id="modal-title" className="text-xl font-bold text-gray-900">Seguindo</h2>
                <button
                  type="button"
                  onClick={handleCloseFollowingModal}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
                  aria-label="Fechar"
                >
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Conteúdo do Modal */}
              <div className="overflow-y-auto max-h-[calc(80vh-80px)] min-h-[200px]">
                {isLoadingFollowing ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brandPurple mb-4"></div>
                    <p className="text-sm text-gray-600">Carregando vendedores...</p>
                  </div>
                ) : (!followingList || followingList.length === 0) ? (
                  <div className="flex flex-col items-center justify-center py-16 px-6">
                    <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6 shadow-inner">
                      <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Você ainda não está seguindo ninguém</h3>
                    <p className="text-sm text-gray-600 text-center max-w-sm leading-relaxed mb-4">
                      Comece a seguir vendedores para ver seus produtos e ofertas na sua timeline!
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseFollowingModal();
                        navigate('/vendedores');
                      }}
                      className="px-4 py-2 bg-brandPurple text-white rounded-lg hover:bg-brandPurpleDark transition-colors text-sm font-medium cursor-pointer"
                    >
                      Descobrir Vendedores
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {followingList.map((item) => (
                      <div
                        key={item.id}
                        className="px-6 py-4 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center">
                          {/* Avatar */}
                          <div className="flex-shrink-0">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center text-white font-semibold text-lg shadow-md">
                              {item.seller?.nickname?.charAt(0).toUpperCase() || 'V'}
                            </div>
                          </div>
                          
                          {/* Informações */}
                          <div className="ml-4 flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => item.seller?.id && navigate(`/vendedor/${item.seller.id}/posts`, { state: { from: 'following' } })}
                              className="px-3 py-1.5 text-sm font-semibold text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
                            >
                              @{item.seller?.nickname || 'Vendedor'}
                            </button>
                            {item.followedAt && (
                              <p className="text-xs text-gray-500 mt-0.5">
                                Seguindo desde {new Date(item.followedAt).toLocaleDateString('pt-BR', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric'
                                })}
                              </p>
                            )}
                          </div>

                          {/* Ações */}
                          <div className="flex-shrink-0 ml-4 flex items-center gap-2">
                            {item.seller?.active !== false && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                Ativo
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => item.seller?.id && handleUnfollow(item.seller.id, item.seller.nickname)}
                              disabled={isUnfollowing[item.seller?.id]}
                              className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isUnfollowing[item.seller?.id] ? 'Removendo...' : 'Deixar de seguir'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Rodapé do Modal */}
              {followingList.length > 0 && (
                <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-3">
                  <p className="text-xs text-center text-gray-500">
                    Total: <span className="font-semibold">{followingList.length}</span> {followingList.length === 1 ? 'vendedor' : 'vendedores'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default Timeline;

import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { getPostsByProfile, getProductById, getProfileById, getUserById } from '../services/api';

function SellerPosts() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sellerProfileId } = useParams();
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [productPrices, setProductPrices] = useState({});
  const [sellerProfile, setSellerProfile] = useState(null);
  const [sellerUser, setSellerUser] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  
  // Determina para onde voltar baseado na origem
  const handleBack = () => {
    const from = location.state?.from;
    
    if (from === 'timeline') {
      // Se veio da timeline, volta para timeline
      navigate('/timeline');
    } else if (from === 'following') {
      // Se veio da lista de seguindo, volta para timeline e abre o modal de seguindo
      navigate('/timeline', { state: { openFollowingModal: true } });
    } else if (from === 'discover') {
      // Se veio da lista de descobrir vendedores, volta para lá
      navigate('/vendedores');
    } else {
      // Default: volta para timeline
      navigate('/timeline');
    }
  };

  useEffect(() => {
    if (sellerProfileId) {
      console.log('sellerProfileId recebido:', sellerProfileId);
      console.log('Tipo do sellerProfileId:', typeof sellerProfileId);
      // Carrega o perfil primeiro para ter o nickname disponível
      loadSellerProfile().then(() => {
        loadSellerPosts();
      });
    }
  }, [sellerProfileId]);

  const loadSellerProfile = async () => {
    setIsLoadingProfile(true);
    try {
      // Converte para número se necessário
      const profileId = parseInt(sellerProfileId, 10);
      if (isNaN(profileId)) {
        console.error('ID do perfil inválido:', sellerProfileId);
        setIsLoadingProfile(false);
        return null;
      }
      
      console.log('Buscando perfil com ID:', profileId);
      const response = await getProfileById(profileId);
      console.log('Perfil carregado:', response.data);
      console.log('Nickname do perfil:', response.data?.nickname);
      console.log('UserId do perfil:', response.data?.userId);
      setSellerProfile(response.data);
      
      // Se o perfil não tiver nickname, busca do usuário
      if (response.data && !response.data.nickname && response.data.userId) {
        try {
          const userResponse = await getUserById(response.data.userId);
          console.log('Usuário carregado:', userResponse.data);
          console.log('Nickname do usuário:', userResponse.data?.nickname);
          setSellerUser(userResponse.data);
        } catch (userErr) {
          console.error('Erro ao carregar usuário:', userErr);
        }
      }
      
      return response.data;
    } catch (err) {
      console.error('Erro ao carregar perfil do vendedor:', err);
      console.error('Detalhes do erro:', err.response?.data);
      console.error('Status do erro:', err.response?.status);
      console.error('URL da requisição:', err.config?.url);
      
      // Tenta buscar o nickname dos posts se o perfil falhar
      // Isso será feito depois que os posts forem carregados
      
      return null;
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const loadSellerPosts = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Converte para número se necessário
      const profileId = parseInt(sellerProfileId, 10);
      if (isNaN(profileId)) {
        setError('ID do perfil inválido');
        setIsLoading(false);
        return;
      }
      
      const response = await getPostsByProfile(profileId);
      const postsData = response.data || [];

      // Se não conseguiu carregar o perfil, tenta obter o nickname do primeiro post
      if (postsData.length > 0) {
        const firstPost = postsData[0];
        if ((firstPost.sellerNickname || firstPost.sellerName) && !sellerProfile?.nickname && !sellerUser?.nickname) {
          // Cria um objeto temporário com o nickname do post
          setSellerProfile(prev => ({
            ...(prev || {}),
            nickname: firstPost.sellerNickname || firstPost.sellerName
          }));
        }
      }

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
    } catch (err) {
      console.error('Erro ao carregar posts do vendedor:', err);
      
      if (err.response?.status === 401) {
        localStorage.removeItem('user_data');
        localStorage.removeItem('current_profile');
        navigate('/login');
      } else if (err.response?.data) {
        const errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || 'Erro ao carregar posts do vendedor';
        setError(errorMessage);
      } else {
        setError('Erro ao carregar posts do vendedor. Tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brandPurple mb-4"></div>
            <p className="text-gray-600">Carregando posts...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Cabeçalho */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleBack}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Posts de {sellerProfile?.nickname || sellerUser?.nickname || (isLoadingProfile ? 'Carregando...' : 'vendedor')}
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Todos os posts deste vendedor
              </p>
            </div>
          </div>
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Nenhum post encontrado
              </h3>
              <p className="text-gray-600">
                Este vendedor ainda não publicou nenhum post.
              </p>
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
                          const nickname = sellerProfile?.nickname || sellerUser?.nickname || post.sellerNickname || post.sellerName;
                          return nickname ? nickname.charAt(0).toUpperCase() : 'V';
                        })()}
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-white">
                          {(() => {
                            const nickname = sellerProfile?.nickname || sellerUser?.nickname || post.sellerNickname || post.sellerName;
                            if (isLoadingProfile && !nickname) return 'Carregando...';
                            return nickname ? `@${nickname}` : 'Vendedor';
                          })()}
                        </p>
                        {post.createdPostAt && (
                          <p className="text-xs text-gray-200">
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
  );
}

export default SellerPosts;

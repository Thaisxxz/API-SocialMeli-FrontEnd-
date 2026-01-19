import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import MyProductsTab from '../../components/seller/MyProductsTab';
import { getPostsByProfile, getPromoPostsByProfile, inactivePost, deletePost, getUserById, countFollowers, getProductById, listFollowers } from '../../services/api';

function SellerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentProfile, setCurrentProfile] = useState(null);
  const [userData, setUserData] = useState(null);
  const [followersCount, setFollowersCount] = useState(0);
  const [activeTab, setActiveTab] = useState('products'); // 'products' ou 'posts'
  const [posts, setPosts] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [errorPosts, setErrorPosts] = useState(null);
  const [isDeleting, setIsDeleting] = useState({});
  const [isInactivating, setIsInactivating] = useState({});
  const [postFilter, setPostFilter] = useState('all'); // 'all', 'active', 'inactive', 'promo'
  const [productPrices, setProductPrices] = useState({}); // { productId: price }
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [followersList, setFollowersList] = useState([]);
  const [isLoadingFollowers, setIsLoadingFollowers] = useState(false);

  useEffect(() => {
    // Verifica se o perfil atual é SELLER
    const profileStr = localStorage.getItem('current_profile');
    const userDataStr = localStorage.getItem('user_data');
    
    if (!profileStr) {
      navigate('/selecao-perfil');
      return;
    }

    const profile = JSON.parse(profileStr);
    setCurrentProfile(profile);

    // Regra de Negócio: Apenas perfis SELLER podem acessar
    if (profile.type !== 'SELLER') {
      navigate('/timeline');
      return;
    }

    // Se houver state na navegação indicando qual aba abrir, use ela
    if (location.state?.activeTab) {
      setActiveTab(location.state.activeTab);
    }

    // Carrega dados do usuário e seguidores
    if (userDataStr) {
      const userData = JSON.parse(userDataStr);
      loadUserData(userData.id);
      loadFollowersCount(profile.id);
    }
  }, [navigate, location]);

  const loadUserData = async (userId) => {
    try {
      const response = await getUserById(userId);
      setUserData(response.data);
    } catch (err) {
      console.error('Erro ao carregar dados do usuário:', err);
    }
  };

  const loadFollowersCount = async (profileId) => {
    try {
      const response = await countFollowers(profileId);
      setFollowersCount(response.data || 0);
    } catch (err) {
      console.error('Erro ao carregar contagem de seguidores:', err);
      setFollowersCount(0);
    }
  };

  const loadFollowersList = async () => {
    if (!currentProfile?.id) return;

    setIsLoadingFollowers(true);
    try {
      const response = await listFollowers(currentProfile.id);
      setFollowersList(response.data || []);
    } catch (err) {
      console.error('Erro ao carregar lista de seguidores:', err);
      setFollowersList([]);
    } finally {
      setIsLoadingFollowers(false);
    }
  };

  const handleOpenFollowersModal = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    console.log('=== ABRINDO MODAL DE SEGUIDORES ===');
    console.log('Perfil atual:', currentProfile);
    console.log('Estado antes:', showFollowersModal);
    setShowFollowersModal(true);
    console.log('Estado depois (deve ser true):', true);
    if (currentProfile?.id) {
      loadFollowersList();
    } else {
      console.warn('Perfil não encontrado, não é possível carregar seguidores');
    }
  };

  const handleCloseFollowersModal = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    console.log('=== FECHANDO MODAL DE SEGUIDORES ===');
    setShowFollowersModal(false);
    console.log('Estado atualizado para false');
  };

  // Carrega posts quando a aba de posts é ativada ou quando o filtro muda
  useEffect(() => {
    if (activeTab === 'posts' && currentProfile?.id) {
      loadPosts();
    }
  }, [activeTab, currentProfile, postFilter]); // postFilter incluído para recarregar quando mudar


  const loadPosts = async () => {
    if (!currentProfile?.id) return;

    setIsLoadingPosts(true);
    setErrorPosts(null);

    try {
      // Se o filtro for 'promo', usa getPromoPostsByProfile
      const response = postFilter === 'promo' 
        ? await getPromoPostsByProfile(currentProfile.id)
        : await getPostsByProfile(currentProfile.id);
      const postsList = response.data || [];
      // Garante que todos os posts tenham o campo active definido
      // Se a API não retornar, assumimos que são ativos por padrão
      // Mas se o post foi inativado localmente, preservamos esse status
      setPosts(prevPosts => {
        const postsMap = new Map(prevPosts.map(p => [p.id, p]));
        return postsList.map(post => {
          const existingPost = postsMap.get(post.id);
          // Se o post existe no estado anterior e foi marcado como inativo, preserva
          if (existingPost && existingPost.active === false) {
            return { ...post, active: false };
          }
          // Caso contrário, usa o valor do backend ou assume como ativo
          return {
            ...post,
            active: post.active !== undefined ? post.active : true
          };
        });
      });

      // Busca preços dos produtos para posts promocionais
      const pricesMap = {};
      await Promise.all(
        postsList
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
      setProductPrices(prev => ({ ...prev, ...pricesMap }));
    } catch (err) {
      console.error('Erro ao carregar posts:', err);
      setErrorPosts('Erro ao carregar posts. Tente novamente.');
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const handleEditPost = (postId) => {
    navigate(`/painel-vendedor/posts/editar/${postId}`);
  };

  const handleInactivePost = async (postId, postTitle) => {
    const confirmed = window.confirm(
      `Tem certeza que deseja inativar o post "${postTitle}"?\n\nO post será marcado como inativo e não aparecerá mais na timeline dos compradores.`
    );

    if (!confirmed) return;

    setIsInactivating(prev => ({ ...prev, [postId]: true }));

    try {
      // Chama a API para inativar
      await inactivePost(postId);
      
      // Captura o filtro atual antes de mudar
      const currentFilter = postFilter;
      
      // Atualiza o post localmente marcando como inativo IMEDIATAMENTE
      setPosts(prevPosts => {
        const updated = prevPosts.map(post => 
          post.id === postId 
            ? { ...post, active: false }
            : post
        );
        console.log('Post atualizado localmente:', updated.find(p => p.id === postId));
        return updated;
      });
      
      // Se estiver filtrando por "active" ou "all", muda para "inactive"
      // para que o post apareça na lista de inativos
      if (currentFilter === 'active' || currentFilter === 'all') {
        setPostFilter('inactive');
      }
      
      // Aguarda um pouco antes de recarregar para dar tempo do backend processar
      setTimeout(async () => {
        await loadPosts();
        // Após recarregar, garante que o filtro continue em 'inactive' se estava em 'active' ou 'all'
        if (currentFilter === 'active' || currentFilter === 'all') {
          setPostFilter('inactive');
        }
      }, 300);
      
    } catch (err) {
      console.error('Erro ao inativar post:', err);
      const errorMessage = typeof err.response?.data === 'string' 
        ? err.response.data 
        : err.response?.data?.message || err.message || 'Erro ao inativar post. Tente novamente.';
      alert(errorMessage);
    } finally {
      setIsInactivating(prev => ({ ...prev, [postId]: false }));
    }
  };

  const handleDeletePost = async (postId, postTitle) => {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir permanentemente o post "${postTitle}"?\n\nEsta ação não pode ser desfeita.`
    );

    if (!confirmed) return;

    setIsDeleting(prev => ({ ...prev, [postId]: true }));

    try {
      await deletePost(postId);
      await loadPosts(); // Recarrega a lista
    } catch (err) {
      console.error('Erro ao excluir post:', err);
      alert('Erro ao excluir post. Tente novamente.');
    } finally {
      setIsDeleting(prev => ({ ...prev, [postId]: false }));
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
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

  // Filtra posts por status
  // Assumimos que posts sem campo active são ativos (active: true)
  const filteredPosts = posts.filter(post => {
    if (postFilter === 'all') return true;
    // Posts promocionais: isPromo === true
    if (postFilter === 'promo') {
      return post.isPromo === true;
    }
    // Posts ativos: active !== false (inclui true, undefined, null)
    if (postFilter === 'active') {
      return post.active !== false;
    }
    // Posts inativos: active === false (exatamente false)
    if (postFilter === 'inactive') {
      return post.active === false;
    }
    return true;
  });
  
  console.log('Filtro atual:', postFilter);
  console.log('Total de posts:', posts.length);
  console.log('Posts filtrados:', filteredPosts.length);
  console.log('Posts com active=false:', posts.filter(p => p.active === false).length);

  const activePostsCount = posts.filter(p => p.active !== false).length;
  const inactivePostsCount = posts.filter(p => p.active === false).length;
  const promoPostsCount = posts.filter(p => p.isPromo === true).length;

  if (!currentProfile || currentProfile.type !== 'SELLER') {
    return null; // Será redirecionado
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 1. Cabeçalho com nome do perfil e botão de seguidores */}
      <header className="bg-gradient-brand shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="h-12 w-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center text-white font-bold text-lg">
                  {userData?.nickname ? userData.nickname.charAt(0).toUpperCase() : currentProfile?.nickname?.charAt(0).toUpperCase() || 'V'}
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">
                  Painel do Vendedor
                </h1>
                <div className="flex items-center gap-4 mt-1">
                  <p className="text-sm text-purple-100">
                    @{userData?.nickname || currentProfile?.nickname || 'Vendedor'}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenFollowersModal}
              className="px-5 py-2.5 border border-white border-opacity-30 rounded-lg shadow-sm text-sm font-medium text-white bg-white bg-opacity-10 hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-all backdrop-blur-sm flex items-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span className="font-semibold">{followersCount}</span>
              <span>seguidores</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. Sistema de Abas (Tabs) */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8" aria-label="Tabs">
            {/* Aba 1: Meus Produtos (Ativa por padrão) */}
            <button
              onClick={() => setActiveTab('products')}
              className={`
                py-4 px-1 border-b-2 font-semibold text-sm transition-all duration-200
                ${
                  activeTab === 'products'
                    ? 'border-brandPurple text-brandPurple'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              <span className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                Meus Produtos
              </span>
            </button>

            {/* Aba 2: Gerenciar Posts */}
            <button
              onClick={() => setActiveTab('posts')}
              className={`
                py-4 px-1 border-b-2 font-semibold text-sm transition-all duration-200
                ${
                  activeTab === 'posts'
                    ? 'border-brandPurple text-brandPurple'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              <span className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Gerenciar Posts
              </span>
            </button>
          </nav>
        </div>
      </div>

      {/* 3. Conteúdo das Abas (troca sem recarregar a página) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'products' && (
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-6">
              <MyProductsTab />
            </div>
          </div>
        )}

        {activeTab === 'posts' && (
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-brandBeigeLight to-white px-6 py-5 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Gerenciar Posts</h2>
                  <p className="text-sm text-gray-500 mt-1">Crie e gerencie suas postagens de marketing</p>
                </div>
                <button
                  onClick={() => navigate('/painel-vendedor/posts/novo')}
                  className="px-6 py-2.5 bg-brandPurple text-white rounded-full font-semibold shadow-lg shadow-brandPurple/50 transition hover:-translate-y-0.5 hover:shadow-xl text-sm flex items-center"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Novo Post
                </button>
              </div>
            </div>
            <div className="p-6">
              {/* Filtros de posts */}
              <div className="mb-6 flex flex-wrap gap-3 items-center">
                <span className="text-sm font-medium text-gray-700">Filtrar por:</span>
                <button
                  onClick={() => setPostFilter('all')}
                  className={`px-5 py-2.5 rounded-full text-sm font-semibold transition hover:-translate-y-0.5 ${
                    postFilter === 'all'
                      ? 'bg-brandPurple text-white shadow-lg shadow-brandPurple/50'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Todos ({posts.length})
                </button>
                <button
                  onClick={() => setPostFilter('promo')}
                  className={`px-5 py-2.5 rounded-full text-sm font-semibold transition hover:-translate-y-0.5 ${
                    postFilter === 'promo'
                      ? 'bg-red-600 text-white shadow-lg shadow-red-600/40'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  🔥 Promoções ({promoPostsCount})
                </button>
                <button
                  onClick={() => setPostFilter('active')}
                  className={`px-5 py-2.5 rounded-full text-sm font-semibold transition hover:-translate-y-0.5 ${
                    postFilter === 'active'
                      ? 'bg-brandPurple text-white shadow-lg shadow-brandPurple/50'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Ativos ({activePostsCount})
                </button>
                <button
                  onClick={() => setPostFilter('inactive')}
                  className={`px-5 py-2.5 rounded-full text-sm font-semibold transition hover:-translate-y-0.5 ${
                    postFilter === 'inactive'
                      ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/40'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Inativos ({inactivePostsCount})
                </button>
              </div>

              {isLoadingPosts ? (
                <div className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brandPurple"></div>
                  <p className="mt-4 text-gray-600">Carregando posts...</p>
                </div>
              ) : errorPosts ? (
                <div className="rounded-md bg-red-50 p-4">
                  <p className="text-sm text-red-800">{errorPosts}</p>
                  <button
                    onClick={loadPosts}
                    className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="text-center py-16 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                <svg className="mx-auto h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                  <p className="text-lg font-medium text-gray-900 mb-2">Nenhum post encontrado</p>
                  <p className="text-sm text-gray-500 mb-4">Comece criando seu primeiro post!</p>
                  <button
                    onClick={() => navigate('/painel-vendedor/posts/novo')}
                    className="px-6 py-3 bg-brandPurple text-white rounded-full font-semibold shadow-lg shadow-brandPurple/50 transition hover:-translate-y-0.5 hover:shadow-xl text-sm"
                  >
                    Criar Primeiro Post
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                  {filteredPosts.map((post) => {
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
                        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-gray-50">
                          <div className="flex items-center gap-2">
                            {post.active === false && (
                              <span className="px-2 py-0.5 text-xs font-medium bg-gray-200 text-gray-700 rounded">
                                Inativo
                              </span>
                            )}
                            {post.isPromo && (
                              <span className="px-2.5 py-0.5 text-xs font-semibold bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-full">
                                🔥 PROMO
                              </span>
                            )}
                          </div>
                          {post.createdPostAt && (
                            <span className="text-xs text-gray-500">
                              {formatDate(post.createdPostAt)}
                            </span>
                          )}
                        </div>

                        {/* Imagem do post - estilo Instagram (quadrada) */}
                        {post.imageUrl && (
                          <div className="w-full aspect-square bg-gray-100 overflow-hidden">
                            <img
                              src={post.imageUrl}
                              alt={post.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        
                        <div className="p-4">
                          {/* Título */}
                          <h3 className="text-base font-semibold text-gray-900 mb-2">{post.title}</h3>

                          {/* Descrição */}
                          <p className="text-sm text-gray-700 mb-3 line-clamp-3 leading-relaxed">{post.description}</p>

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
                                  <span className="text-lg font-bold text-red-600">
                                    por: {formatPrice(discountedPrice)}
                                  </span>
                                  {post.discount && (
                                    <span className="px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 rounded">
                                      {post.discount}% OFF
                                    </span>
                                  )}
                                </div>
                              ) : originalPrice ? (
                                <p className="text-base font-bold text-gray-900">
                                  {formatPrice(originalPrice)}
                                </p>
                              ) : null}
                            </div>
                          )}

                          {/* Botões de ação */}
                          <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                            <button
                              onClick={() => handleEditPost(post.id)}
                              className="flex-1 px-4 py-2.5 text-sm font-semibold text-brandPurple bg-purple-50 hover:bg-purple-100 rounded-full transition hover:-translate-y-0.5 shadow-md shadow-brandPurple/30 flex items-center justify-center"
                              title="Editar post"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              Editar
                            </button>
                            {post.active !== false ? (
                              <button
                                onClick={() => handleInactivePost(post.id, post.title)}
                                disabled={isInactivating[post.id]}
                                className="flex-1 px-4 py-2.5 text-sm font-semibold text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-full transition hover:-translate-y-0.5 shadow-md shadow-orange-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                                title="Inativar post"
                              >
                                {isInactivating[post.id] ? (
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-600"></div>
                                ) : (
                                  <>
                                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                    </svg>
                                    Inativar
                                  </>
                                )}
                              </button>
                            ) : (
                              <span className="flex-1 px-3 py-2 text-sm font-medium text-gray-500 bg-gray-100 rounded-lg flex items-center justify-center">
                                Inativo
                              </span>
                            )}
                            <button
                              onClick={() => handleDeletePost(post.id, post.title)}
                              disabled={isDeleting[post.id]}
                              className="flex-1 px-4 py-2.5 text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-full transition hover:-translate-y-0.5 shadow-md shadow-red-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                              title="Excluir post"
                            >
                              {isDeleting[post.id] ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                              ) : (
                                <>
                                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                  Excluir
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Modal de Seguidores */}
      {showFollowersModal ? (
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
          onClick={handleCloseFollowersModal}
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
                <h2 id="modal-title" className="text-xl font-bold text-gray-900">Seguidores</h2>
                <button
                  onClick={handleCloseFollowersModal}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  aria-label="Fechar"
                >
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Conteúdo do Modal */}
              <div className="overflow-y-auto max-h-[calc(80vh-80px)] min-h-[200px]">
                {isLoadingFollowers ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brandPurple mb-4"></div>
                    <p className="text-sm text-gray-600">Carregando seguidores...</p>
                  </div>
                ) : (!followersList || followersList.length === 0) ? (
                  <div className="flex flex-col items-center justify-center py-16 px-6">
                    <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6 shadow-inner">
                      <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Você ainda não tem seguidores</h3>
                    <p className="text-sm text-gray-600 text-center max-w-sm leading-relaxed">
                      Quando pessoas começarem a seguir seu perfil de vendedor, elas aparecerão aqui. 
                      Compartilhe seus produtos e posts para atrair mais seguidores!
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {followersList.map((follower) => (
                      <div
                        key={follower.id}
                        className="px-6 py-4 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center">
                          {/* Avatar */}
                          <div className="flex-shrink-0">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold text-lg shadow-md">
                              {follower.follower?.nickname?.charAt(0).toUpperCase() || 'U'}
                            </div>
                          </div>
                          
                          {/* Informações */}
                          <div className="ml-4 flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                // Pode navegar para uma página de perfil do comprador no futuro
                                // Por enquanto, apenas torna o username clicável
                                const buyerProfileId = follower.follower?.id;
                                if (buyerProfileId) {
                                  // Futuro: navigate(`/perfil/${buyerProfileId}`);
                                }
                              }}
                              className="px-3 py-1.5 text-sm font-semibold text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
                            >
                              @{follower.follower?.nickname || 'Usuário'}
                            </button>
                            {follower.followedAt && (
                              <p className="text-xs text-gray-500 mt-0.5">
                                Seguindo desde {new Date(follower.followedAt).toLocaleDateString('pt-BR', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric'
                                })}
                              </p>
                            )}
                          </div>

                          {/* Badge de status */}
                          {follower.follower?.active !== false && (
                            <div className="flex-shrink-0 ml-4">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                Ativo
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Rodapé do Modal (opcional) */}
              {followersList.length > 0 && (
                <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-3">
                  <p className="text-xs text-center text-gray-500">
                    Total: <span className="font-semibold">{followersList.length}</span> {followersList.length === 1 ? 'seguidor' : 'seguidores'}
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

export default SellerDashboard;

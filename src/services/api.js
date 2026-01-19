import axios from 'axios';

// Configuração base do Axios
// Em desenvolvimento, usa o proxy do Vite (/api) para evitar problemas de CORS
// Em produção, você pode usar uma variável de ambiente
const api = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para adicionar token de autenticação (se necessário no futuro)
api.interceptors.request.use(
  (config) => {
    // Adicionar token de autenticação aqui se necessário
    // const token = localStorage.getItem('token');
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para tratamento de erros
api.interceptors.response.use(
  (response) => {
    // Retorna apenas os dados da resposta em caso de sucesso
    return response;
  },
  (error) => {
    // Tratamento global de erros pode ser adicionado aqui
    return Promise.reject(error);
  }
);

// ==================== USUÁRIOS ====================

/**
 * Lista todos os usuários
 * @returns {Promise} Lista de usuários
 */
export const getAllUsers = () => {
  return api.get('/users');
};

/**
 * Cria um novo usuário
 * @param {Object} userData - Dados do usuário (UserCreateDTO)
 * @returns {Promise} Usuário criado
 */
export const createUser = (userData) => {
  return api.post('/users', userData);
};

/**
 * Realiza login de usuário
 * @param {Object} loginData - Dados de login (LoginDTO)
 * @returns {Promise} Dados do usuário autenticado
 */
export const login = (loginData) => {
  return api.post('/users/login', loginData);
};

/**
 * Busca usuário por ID
 * @param {number} id - ID do usuário
 * @returns {Promise} Dados do usuário
 */
export const getUserById = (id) => {
  return api.get(`/users/${id}`);
};

// ==================== PRODUTOS ====================

/**
 * Busca produto por ID
 * @param {number} id - ID do produto
 * @returns {Promise} Dados do produto
 */
export const getProductById = (id) => {
  return api.get(`/products/${id}`);
};

/**
 * Atualiza dados de um produto
 * @param {number} id - ID do produto a ser atualizado
 * @param {Object} productData - Dados do produto (ProductUpdateDTO)
 * @returns {Promise} Produto atualizado
 */
export const updateProduct = (id, productData) => {
  return api.put(`/products/${id}`, productData);
};

/**
 * Inativa um produto
 * @param {number} id - ID do produto a ser inativado
 * @returns {Promise}
 */
export const deleteProduct = (id) => {
  return api.delete(`/products/${id}`);
};

/**
 * Cria um novo produto
 * @param {Object} productData - Dados do produto (CreateProductDTO)
 * @returns {Promise} Produto criado
 */
export const createProduct = (productData) => {
  return api.post('/products', productData);
};

/**
 * Busca produtos por nome
 * @param {string} name - Nome do produto para busca
 * @returns {Promise} Lista de produtos filtrados
 */
export const searchProductsByName = (name) => {
  return api.get('/products/search', {
    params: { name },
  });
};

/**
 * Lista produtos por categoria
 * @param {number} categoryId - ID da categoria
 * @returns {Promise} Lista de produtos da categoria
 */
export const getProductsByCategory = (categoryId) => {
  return api.get(`/products/category/${categoryId}`);
};

/**
 * Lista todos os produtos ativos
 * @returns {Promise} Lista de produtos ativos
 */
export const getActiveProducts = () => {
  return api.get('/products/active');
};

// ==================== PERFIS ====================

/**
 * Lista todos os perfis ativos
 * @returns {Promise} Lista de perfis ativos
 */
export const getAllActiveProfiles = () => {
  return api.get('/profiles');
};

/**
 * Cria um novo perfil
 * @param {Object} profileData - Dados do perfil (CreateProfileDTO)
 * @returns {Promise} Perfil criado
 */
export const createProfile = (profileData) => {
  return api.post('/profiles', profileData);
};

/**
 * Lista todos os perfis de um usuário
 * @param {number} userId - ID do usuário
 * @returns {Promise} Lista de perfis do usuário
 */
export const getProfilesByUser = (userId) => {
  return api.get(`/profiles/user/${userId}`);
};

/**
 * Lista perfis por tipo
 * @param {string} type - Tipo do perfil (SELLER ou BUYER)
 * @returns {Promise} Lista de perfis filtrados por tipo
 */
export const getProfilesByType = (type) => {
  return api.get(`/profiles/type/${type}`);
};

/**
 * Busca perfil por ID
 * @param {number} id - ID do perfil
 * @returns {Promise} Dados do perfil
 */
export const getProfileById = (id) => {
  return api.get(`/profiles/${id}`);
};

// ==================== POSTS ====================

/**
 * Cria uma nova postagem
 * @param {Object} postData - Dados do post (PostCreateDTO)
 * @returns {Promise} Post criado
 */
export const createPost = (postData) => {
  return api.post('/posts', postData);
};

/**
 * Atualiza um post existente
 * @param {string} id - ID do post (UUID)
 * @param {Object} postData - Dados do post (PostUpdateDTO)
 * @returns {Promise} Post atualizado
 */
export const updatePost = (id, postData) => {
  return api.put(`/posts/update/${id}`, postData);
};

/**
 * Inativa um post existente
 * @param {string} id - ID do post (UUID)
 * @returns {Promise}
 */
export const inactivePost = (id) => {
  return api.patch(`/posts/inactive/${id}`);
};

/**
 * Busca post por ID
 * @param {string} id - ID do post (UUID)
 * @returns {Promise} Dados do post
 */
export const getPostById = (id) => {
  return api.get(`/posts/${id}`);
};

/**
 * Lista a timeline de um comprador
 * @param {number} buyerProfileId - ID do comprador
 * @param {string} order - Ordenação (opcional)
 * @returns {Promise} Timeline do comprador
 */
export const getTimeline = (buyerProfileId, order = null) => {
  const params = order ? { order } : {};
  return api.get(`/posts/timeline/${buyerProfileId}`, { params });
};

/**
 * Lista todos os posts de um perfil
 * @param {number} profileId - ID do perfil
 * @param {string} order - Ordenação (opcional)
 * @returns {Promise} Lista de posts do perfil
 */
export const getPostsByProfile = (profileId, order = null) => {
  const params = order ? { order } : {};
  return api.get(`/posts/profile/${profileId}`, { params });
};

/**
 * Lista todos os posts promocionais de um perfil
 * @param {number} profileId - ID do perfil
 * @param {string} order - Ordenação (opcional)
 * @returns {Promise} Lista de posts promocionais
 */
export const getPromoPostsByProfile = (profileId, order = null) => {
  const params = order ? { order } : {};
  return api.get(`/posts/profile/${profileId}/promo`, { params });
};

/**
 * Remove um post
 * @param {string} id - ID do post (UUID)
 * @returns {Promise}
 */
export const deletePost = (id) => {
  return api.delete(`/posts/delete/${id}`);
};

// ==================== SEGUIDORES ====================

/**
 * Verifica se comprador está seguindo um vendedor
 * @param {number} buyerProfileId - ID do perfil do comprador
 * @param {number} sellerProfileId - ID do perfil do vendedor
 * @returns {Promise} Boolean indicando se está seguindo
 */
export const isFollowing = (buyerProfileId, sellerProfileId) => {
  return api.get(`/followers/${buyerProfileId}/following/${sellerProfileId}`);
};

/**
 * Seguir um vendedor (comprador começa a seguir vendedor)
 * @param {number} buyerProfileId - ID do perfil do comprador
 * @param {number} sellerProfileId - ID do perfil do vendedor
 * @returns {Promise}
 */
export const follow = (buyerProfileId, sellerProfileId) => {
  return api.post(`/followers/${buyerProfileId}/following/${sellerProfileId}`);
};

/**
 * Deixar de seguir um vendedor
 * @param {number} buyerProfileId - ID do perfil do comprador
 * @param {number} sellerProfileId - ID do perfil do vendedor
 * @returns {Promise}
 */
export const unfollow = (buyerProfileId, sellerProfileId) => {
  return api.delete(`/followers/${buyerProfileId}/following/${sellerProfileId}`);
};

/**
 * Lista todos os seguidores de um vendedor
 * @param {number} sellerProfileId - ID do perfil do vendedor
 * @param {string} order - Ordenação: name_asc, name_desc (opcional)
 * @returns {Promise} Lista de seguidores
 */
export const listFollowers = (sellerProfileId, order = null) => {
  const params = order ? { order } : {};
  return api.get(`/followers/${sellerProfileId}/followers`, { params });
};

/**
 * Conta quantos seguidores um vendedor possui
 * @param {number} sellerProfileId - ID do perfil do vendedor
 * @returns {Promise} Número de seguidores
 */
export const countFollowers = (sellerProfileId) => {
  return api.get(`/followers/${sellerProfileId}/followers/count`);
};

/**
 * Lista todos os vendedores que um comprador está seguindo
 * @param {number} buyerProfileId - ID do perfil do comprador
 * @param {string} order - Ordenação: name_asc, name_desc (opcional)
 * @returns {Promise} Lista de vendedores seguindo
 */
export const listFollowing = (buyerProfileId, order = null) => {
  const params = order ? { order } : {};
  return api.get(`/followers/${buyerProfileId}/following`, { params });
};

/**
 * Conta quantos vendedores um comprador está seguindo
 * @param {number} buyerProfileId - ID do perfil do comprador
 * @returns {Promise} Número de vendedores seguindo
 */
export const countFollowing = (buyerProfileId) => {
  return api.get(`/followers/${buyerProfileId}/following/count`);
};

// ==================== CATEGORIAS ====================

/**
 * Lista todas as categorias
 * @returns {Promise} Lista de categorias
 */
export const getAllCategories = () => {
  return api.get('/categories');
};

/**
 * Cria uma nova categoria
 * @param {Object} categoryData - Dados da categoria (CreateCategoryDTO)
 * @returns {Promise} Categoria criada
 */
export const createCategory = (categoryData) => {
  return api.post('/categories', categoryData);
};

/**
 * Busca categoria por ID
 * @param {number} id - ID da categoria
 * @returns {Promise} Dados da categoria
 */
export const getCategoryById = (id) => {
  return api.get(`/categories/${id}`);
};

/**
 * Busca categorias por nome
 * @param {string} name - Texto a ser buscado no nome da categoria
 * @returns {Promise} Lista de categorias filtradas por nome
 */
export const searchCategoriesByName = (name) => {
  return api.get('/categories/search', {
    params: { name },
  });
};

export default api;

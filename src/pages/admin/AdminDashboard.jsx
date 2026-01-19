import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserById, getProductById, getCategoryById, getPostById, updateProduct, updatePost, getAllUsers, getAllActiveProfiles } from '../../services/api';
import UpdateButton from '../../components/UpdateButton';

function AdminDashboard() {
  const navigate = useNavigate();
  const [searchType, setSearchType] = useState(''); // 'user', 'product', 'category', 'post'
  const [searchId, setSearchId] = useState('');
  const [data, setData] = useState(null);
  const [formData, setFormData] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('search'); // 'search' ou 'list'
  const [listType, setListType] = useState('users'); // 'users' ou 'profiles'
  const [listData, setListData] = useState([]);
  const [isLoadingList, setIsLoadingList] = useState(false);

  useEffect(() => {
    // Segurança: Se o usuário tentar acessar essa rota sem ter isAdmin=true no localStorage, redirecione para o Login
    const isAdmin = localStorage.getItem('isAdmin') === 'true';
    
    if (!isAdmin) {
      navigate('/login');
      return;
    }
  }, [navigate]);

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!searchType || !searchId.trim()) {
      setError('Selecione um tipo e informe um ID');
      return;
    }

    setIsLoading(true);
    setError(null);
    setData(null);
    setFormData({});

    try {
      let response;
      
      // Busca os dados baseado no tipo escolhido
      switch (searchType) {
        case 'user':
          response = await getUserById(parseInt(searchId, 10));
          break;
        case 'product':
          response = await getProductById(parseInt(searchId, 10));
          break;
        case 'category':
          response = await getCategoryById(parseInt(searchId, 10));
          break;
        case 'post':
          response = await getPostById(searchId);
          break;
        default:
          throw new Error('Tipo inválido');
      }

      const fetchedData = response.data;
      setData(fetchedData);
      
      // Preenche o formData baseado no tipo
      if (searchType === 'product') {
        setFormData({
          name: fetchedData.name || '',
          description: fetchedData.description || '',
          price: fetchedData.price?.toString() || '',
        });
      } else if (searchType === 'post') {
        setFormData({
          title: fetchedData.title || '',
          description: fetchedData.description || '',
          discount: fetchedData.discount?.toString() || '',
          isPromo: fetchedData.isPromo || false,
        });
      }
    } catch (err) {
      console.error('Erro ao buscar dados:', err);
      
      if (err.response?.status === 404) {
        setError('Registro não encontrado. Verifique o ID informado.');
      } else if (err.response?.data) {
        const errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || 'Erro ao buscar dados';
        setError(errorMessage);
      } else {
        setError('Erro ao buscar dados. Tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    setError(null);

    try {
      if (searchType === 'product') {
        const productData = {
          name: formData.name.trim(),
          description: formData.description.trim(),
          price: parseFloat(formData.price),
        };
        const response = await updateProduct(data.id, productData);
        const updatedData = response.data;
        setData(updatedData);
        setFormData({
          name: updatedData.name || '',
          description: updatedData.description || '',
          price: updatedData.price?.toString() || '',
        });
        alert('Produto atualizado com sucesso!');
      } else if (searchType === 'post') {
        const postData = {
          title: formData.title.trim(),
          description: formData.description.trim(),
          isPromo: formData.isPromo,
        };
        if (formData.isPromo && formData.discount) {
          postData.discount = parseFloat(formData.discount);
        }
        const response = await updatePost(data.id, postData);
        const updatedData = response.data;
        setData(updatedData);
        setFormData({
          title: updatedData.title || '',
          description: updatedData.description || '',
          discount: updatedData.discount?.toString() || '',
          isPromo: updatedData.isPromo || false,
        });
        alert('Post atualizado com sucesso!');
      }
    } catch (err) {
      console.error('Erro ao salvar:', err);
      
      if (err.response?.data) {
        const errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || 'Erro ao salvar alterações';
        setError(errorMessage);
      } else {
        setError('Erro ao salvar alterações. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('isAdmin');
    navigate('/login');
  };

  const loadUsersList = async () => {
    setIsLoadingList(true);
    setError(null);
    try {
      const response = await getAllUsers();
      setListData(response.data || []);
    } catch (err) {
      console.error('Erro ao carregar lista de usuários:', err);
      setError('Erro ao carregar lista de usuários. Tente novamente.');
    } finally {
      setIsLoadingList(false);
    }
  };

  const loadProfilesList = async () => {
    setIsLoadingList(true);
    setError(null);
    try {
      const response = await getAllActiveProfiles();
      setListData(response.data || []);
    } catch (err) {
      console.error('Erro ao carregar lista de perfis:', err);
      setError('Erro ao carregar lista de perfis. Tente novamente.');
    } finally {
      setIsLoadingList(false);
    }
  };

  useEffect(() => {
    if (viewMode === 'list') {
      if (listType === 'users') {
        loadUsersList();
      } else if (listType === 'profiles') {
        loadProfilesList();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, listType]);

  const isEditable = searchType === 'product' || searchType === 'post';
  const isReadOnly = searchType === 'user' || searchType === 'category';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Cabeçalho */}
      <header className="bg-gradient-brand shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div>
              <h1 className="text-2xl font-bold text-white">Painel Administrativo</h1>
              <p className="text-sm text-purple-100 mt-0.5">Gerenciamento de registros</p>
            </div>
            <button
              onClick={handleLogout}
              className="px-6 py-2.5 border border-white border-opacity-30 rounded-full shadow-lg shadow-white/20 text-sm font-semibold text-white bg-white bg-opacity-10 hover:bg-opacity-20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition hover:-translate-y-0.5 backdrop-blur-sm"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toggle entre Busca e Lista */}
        <div className="mb-6 flex gap-3">
          <button
            onClick={() => setViewMode('search')}
            className={`px-5 py-2.5 rounded-full text-sm font-semibold transition hover:-translate-y-0.5 ${
              viewMode === 'search'
                ? 'bg-brandPurple text-white shadow-lg shadow-brandPurple/50'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Buscar Registro
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-5 py-2.5 rounded-full text-sm font-semibold transition hover:-translate-y-0.5 ${
              viewMode === 'list'
                ? 'bg-brandPurple text-white shadow-lg shadow-brandPurple/50'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Listar Registros
          </button>
        </div>

        {viewMode === 'list' ? (
          <>
            {/* Listagem de Registros */}
            <div className="bg-white rounded-3xl shadow-2xl shadow-purple-600/20 border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Listar Registros</h2>
            
            {/* Seletor de tipo de lista */}
            <div className="mb-4">
              <label htmlFor="listType" className="block text-sm font-medium text-gray-700 mb-2">
                Tipo de Lista
              </label>
              <select
                id="listType"
                value={listType}
                onChange={(e) => setListType(e.target.value)}
                className="block w-full px-5 py-3 border border-slate-200 rounded-full shadow-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
              >
                <option value="users">Usuários</option>
                <option value="profiles">Perfis</option>
              </select>
            </div>

            {error && (
              <div className="mb-4 rounded-md bg-red-50 p-4">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            {isLoadingList ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                <p className="mt-4 text-gray-600">Carregando...</p>
              </div>
            ) : listData.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                <p className="text-lg font-medium text-gray-900 mb-2">Nenhum registro encontrado</p>
                <p className="text-sm text-gray-500">Não há {listType === 'users' ? 'usuários' : 'perfis'} cadastrados.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {listType === 'users' ? (
                        <>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nickname</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Telefone</th>
                        </>
                      ) : (
                        <>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nickname</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ativo</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User ID</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {listData.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        {listType === 'users' ? (
                          <>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.id}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">@{item.nickname}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.email}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.phone}</td>
                          </>
                        ) : (
                          <>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.id}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                item.type === 'SELLER' 
                                  ? 'bg-purple-100 text-purple-800' 
                                  : 'bg-green-100 text-green-800'
                              }`}>
                                {item.type === 'SELLER' ? 'Vendedor' : 'Comprador'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.nickname ? `@${item.nickname}` : '-'}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                item.active 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {item.active ? 'Ativo' : 'Inativo'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.userId}</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            </div>
          </>
        ) : (
          <>
            {/* Estrutura de Busca */}
            <div className="bg-white rounded-3xl shadow-2xl shadow-purple-600/20 border border-gray-200 p-6 mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Buscar Registro</h2>
              
              <form onSubmit={handleSearch} className="space-y-4">
                {/* 1. Select para escolher o tipo */}
                <div>
                  <label htmlFor="searchType" className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de Registro
                  </label>
                  <select
                    id="searchType"
                    value={searchType}
                    onChange={(e) => {
                      setSearchType(e.target.value);
                      setData(null);
                      setFormData({});
                      setError(null);
                    }}
                    className="block w-full px-5 py-3 border border-slate-200 rounded-full shadow-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
                  >
                    <option value="">Selecione um tipo</option>
                    <option value="user">Usuário</option>
                    <option value="product">Produto</option>
                    <option value="category">Categoria</option>
                    <option value="post">Post</option>
                  </select>
                </div>

                {/* 2. Input para o ID */}
                <div>
                  <label htmlFor="searchId" className="block text-sm font-medium text-gray-700 mb-2">
                    ID
                  </label>
                  <input
                    id="searchId"
                    type="text"
                    value={searchId}
                    onChange={(e) => setSearchId(e.target.value)}
                    placeholder={searchType === 'post' ? 'UUID do post' : 'ID numérico'}
                    className="block w-full px-5 py-3 border border-slate-200 rounded-full shadow-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
                  />
                </div>

                {/* 3. Botão 'Buscar' */}
                <button
                  type="submit"
                  disabled={isLoading || !searchType || !searchId.trim()}
                  className="w-full px-6 py-2.5 border border-transparent rounded-full shadow-lg shadow-brandPurple/50 text-sm font-semibold text-white bg-brandPurple hover:bg-brandPurpleDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple disabled:opacity-50 disabled:cursor-not-allowed transition hover:-translate-y-0.5 hover:shadow-xl"
                >
                  {isLoading ? 'Buscando...' : 'Buscar'}
                </button>
              </form>

              {error && (
                <div className="mt-4 rounded-md bg-red-50 p-4">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}
            </div>

        {/* Lógica de Exibição e Edição */}
        {data && (
          <div className="bg-white rounded-3xl shadow-2xl shadow-purple-600/20 border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {searchType === 'user' && 'Dados do Usuário'}
                {searchType === 'product' && 'Dados do Produto'}
                {searchType === 'category' && 'Dados da Categoria'}
                {searchType === 'post' && 'Dados do Post'}
              </h2>
              {(searchType === 'product' || searchType === 'post') && (
                <UpdateButton 
                  onClick={handleSave}
                  disabled={isSubmitting}
                />
              )}
            </div>

            {/* CASO 2: Usuário ou Categoria (Apenas Leitura) */}
            {isReadOnly && (
              <>
                <div className="mb-4 rounded-md bg-yellow-50 border border-yellow-200 p-4">
                  <p className="text-sm text-yellow-800 font-medium">
                    ⚠️ Edição indisponível para este tipo de registro
                  </p>
                </div>

                <div className="space-y-4">
                  {Object.entries(data).map(([key, value]) => (
                    <div key={key}>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {key.charAt(0).toUpperCase() + key.slice(1)}
                      </label>
                      <input
                        type="text"
                        value={value?.toString() || ''}
                        disabled
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600 sm:text-sm cursor-not-allowed"
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* CASO 1: Produto ou Post (Editáveis) */}
            {isEditable && searchType === 'product' && (
              <form className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    Nome
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleFormChange}
                    className="block w-full px-5 py-3 border border-slate-200 rounded-full shadow-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
                  />
                </div>

                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Descrição
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    rows={4}
                    value={formData.description}
                    onChange={handleFormChange}
                    className="block w-full px-5 py-3 border border-slate-200 rounded-full shadow-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
                  />
                </div>

                <div>
                  <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                    Preço
                  </label>
                  <input
                    id="price"
                    name="price"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={formData.price}
                    onChange={handleFormChange}
                    className="block w-full px-5 py-3 border border-slate-200 rounded-full shadow-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
                  />
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSubmitting}
                    className="px-6 py-2.5 border border-transparent rounded-full shadow-lg shadow-brandPurple/50 text-sm font-semibold text-white bg-brandPurple hover:bg-brandPurpleDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple disabled:opacity-50 disabled:cursor-not-allowed transition hover:-translate-y-0.5 hover:shadow-xl"
                  >
                    {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
                </div>
              </form>
            )}

            {isEditable && searchType === 'post' && (
              <form className="space-y-4">
                <div>
                  <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                    Título
                  </label>
                  <input
                    id="title"
                    name="title"
                    type="text"
                    value={formData.title}
                    onChange={handleFormChange}
                    className="block w-full px-5 py-3 border border-slate-200 rounded-full shadow-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
                  />
                </div>

                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Descrição
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    rows={4}
                    value={formData.description}
                    onChange={handleFormChange}
                    className="block w-full px-5 py-3 border border-slate-200 rounded-full shadow-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    id="isPromo"
                    name="isPromo"
                    type="checkbox"
                    checked={formData.isPromo}
                    onChange={handleFormChange}
                    className="h-4 w-4 text-purple-600 focus:ring-brandPurple border-gray-300 rounded"
                  />
                  <label htmlFor="isPromo" className="ml-2 block text-sm text-gray-700">
                    É Promoção?
                  </label>
                </div>

                {formData.isPromo && (
                  <div>
                    <label htmlFor="discount" className="block text-sm font-medium text-gray-700 mb-1">
                      Desconto (%)
                    </label>
                    <input
                      id="discount"
                      name="discount"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={formData.discount}
                      onChange={handleFormChange}
                      className="block w-full px-5 py-3 border border-slate-200 rounded-full shadow-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
                    />
                  </div>
                )}

                <div className="pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSubmitting}
                    className="px-6 py-2.5 border border-transparent rounded-full shadow-lg shadow-brandPurple/50 text-sm font-semibold text-white bg-brandPurple hover:bg-brandPurpleDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple disabled:opacity-50 disabled:cursor-not-allowed transition hover:-translate-y-0.5 hover:shadow-xl"
                  >
                    {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
                </div>
              </form>
            )}
            </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;

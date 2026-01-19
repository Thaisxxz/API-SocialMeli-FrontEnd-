import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getActiveProducts, deleteProduct, searchProductsByName, getProductById, getProductsByCategory, getAllCategories } from '../../services/api';

function MyProductsTab() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('name'); // 'name' ou 'price'
  const [isDeleting, setIsDeleting] = useState({}); // { productId: boolean }
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef(null);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);

  useEffect(() => {
    loadProducts();
    loadCategories();
  }, []);

  useEffect(() => {
    // Quando a categoria selecionada mudar, carrega produtos dessa categoria
    if (selectedCategoryId) {
      loadProductsByCategory(selectedCategoryId);
    } else if (!searchTerm.trim()) {
      // Se não houver categoria selecionada e não houver busca, carrega todos
      loadProducts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategoryId]);

  useEffect(() => {
    // Aplica ordenação quando produtos ou sortBy mudam
    if (products.length > 0) {
      const sorted = [...products];
      
      if (sortBy === 'name') {
        // Ordenar por Nome (A-Z)
        sorted.sort((a, b) => {
          const nameA = (a.name || '').toLowerCase();
          const nameB = (b.name || '').toLowerCase();
          return nameA.localeCompare(nameB);
        });
      } else if (sortBy === 'price') {
        // Ordenar por Preço (Menor-Maior)
        sorted.sort((a, b) => {
          const priceA = a.price || 0;
          const priceB = b.price || 0;
          return priceA - priceB;
        });
      }
      
      setFilteredProducts(sorted);
    } else {
      setFilteredProducts([]);
    }
  }, [products, sortBy]);

  // Busca produtos quando o termo de busca muda
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!searchTerm.trim()) {
      // Se o campo de busca estiver vazio, carrega produtos baseado na categoria selecionada
      setError(null);
      if (selectedCategoryId) {
        loadProductsByCategory(selectedCategoryId);
      } else {
        loadProducts();
      }
      return;
    }

    // Debounce: aguarda 500ms após o usuário parar de digitar
    searchTimeoutRef.current = setTimeout(() => {
      performSearch(searchTerm.trim());
    }, 500);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const performSearch = async (term) => {
    setIsSearching(true);
    setError(null);

    try {
      // Verifica se o termo é um número (busca por ID)
      const isNumeric = /^\d+$/.test(term);
      
      if (isNumeric) {
        // Busca por ID
        try {
          const response = await getProductById(parseInt(term, 10));
          setProducts([response.data]);
        } catch (err) {
          if (err.response?.status === 404) {
            setProducts([]);
            setError(`Produto com ID ${term} não encontrado.`);
          } else {
            throw err;
          }
        }
      } else {
        // Busca por nome (ou parte do nome)
        const response = await searchProductsByName(term);
        setProducts(response.data || []);
      }
    } catch (err) {
      console.error('Erro ao buscar produtos:', err);
      setError('Erro ao buscar produtos. Tente novamente.');
      setProducts([]);
    } finally {
      setIsSearching(false);
    }
  };

  const loadProducts = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Busque os produtos usando GET /products/active
      const response = await getActiveProducts();
      const productsList = response.data || [];
      setProducts(productsList);
    } catch (err) {
      console.error('Erro ao carregar produtos:', err);
      
      if (err.response?.status === 401) {
        localStorage.removeItem('user_data');
        localStorage.removeItem('current_profile');
        navigate('/login');
      } else if (err.response?.data) {
        const errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || 'Erro ao carregar produtos';
        setError(errorMessage);
      } else {
        setError('Erro ao carregar produtos. Tente novamente.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadCategories = async () => {
    setIsLoadingCategories(true);
    try {
      const response = await getAllCategories();
      setCategories(response.data || []);
    } catch (err) {
      console.error('Erro ao carregar categorias:', err);
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const loadProductsByCategory = async (categoryId) => {
    setIsLoading(true);
    setError(null);
    setSearchTerm(''); // Limpa a busca quando filtra por categoria

    try {
      const response = await getProductsByCategory(categoryId);
      setProducts(response.data || []);
    } catch (err) {
      console.error('Erro ao carregar produtos por categoria:', err);
      setError('Erro ao carregar produtos da categoria. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (productId) => {
    // 3. Edição: Em cada card de produto, adicione um ícone de 'Lápis'. Ao clicar, leve para a tela de edição
    navigate(`/painel-vendedor/produtos/editar/${productId}`);
  };

  const handleDelete = async (productId, productName) => {
    // 4. Exclusão: Ícone de 'Lixeira'. Ao clicar, confirme com window.confirm
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir o produto "${productName}"?\n\nEsta ação não pode ser desfeita.`
    );

    if (!confirmed) {
      return;
    }

    setIsDeleting(prev => ({ ...prev, [productId]: true }));

    try {
      // Chame DELETE /products/{id}
      await deleteProduct(productId);
      
      // Após sucesso, remova o item da lista
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (err) {
      console.error('Erro ao excluir produto:', err);
      
      let errorMessage = 'Erro ao excluir produto. Tente novamente.';
      if (err.response?.data) {
        errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || errorMessage;
      }
      
      alert(errorMessage);
    } finally {
      setIsDeleting(prev => ({ ...prev, [productId]: false }));
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(price);
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brandPurple"></div>
        <p className="mt-4 text-gray-600">Carregando produtos...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md bg-red-50 p-4">
        <p className="text-sm text-red-800">{error}</p>
        <button
          onClick={loadProducts}
          className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Filtro por categoria */}
      <div className="mb-4">
        <label htmlFor="categoryFilter" className="block text-sm font-medium text-gray-700 mb-2">
          Filtrar por Categoria
        </label>
        <select
          id="categoryFilter"
          value={selectedCategoryId}
          onChange={(e) => setSelectedCategoryId(e.target.value)}
          className="block w-full px-5 py-3 border border-slate-200 rounded-full bg-white text-sm focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple transition"
          disabled={isLoadingCategories}
        >
          <option value="">Todas as categorias</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {/* Barra de busca */}
      <div className="mb-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome ou ID do produto..."
            className="block w-full pl-10 pr-10 py-3 border border-slate-200 rounded-full leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:border-brandPurple focus:ring-1 focus:ring-brandPurple text-sm transition"
          />
          {searchTerm && !isSearching && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              title="Limpar busca"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          {isSearching && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-brandPurple"></div>
            </div>
          )}
        </div>
        {searchTerm && !isSearching && (
          <p className="mt-2 text-sm text-gray-600">
            {filteredProducts.length > 0 
              ? `Mostrando ${filteredProducts.length} resultado(s) para "${searchTerm}"`
              : `Nenhum resultado encontrado para "${searchTerm}"`
            }
          </p>
        )}
        {error && searchTerm && (
          <p className="mt-2 text-sm text-red-600">{error}</p>
        )}
      </div>

      {/* Cabeçalho com botão Novo Produto e ordenação */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">
            {searchTerm ? `Resultados: ${filteredProducts.length}` : `Total de Produtos: ${filteredProducts.length}`}
          </h3>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* 5. Ordenação: Adicione um <select> no topo */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-5 py-2.5 border border-slate-200 rounded-full text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple transition"
          >
            <option value="name">Ordenar por Nome (A-Z)</option>
            <option value="price">Ordenar por Preço (Menor-Maior)</option>
          </select>

          {/* 2. Criação: Botão 'Novo Produto' */}
          <button
            onClick={() => navigate('/painel-vendedor/produtos/novo')}
            className="px-6 py-2.5 bg-brandPurple text-white rounded-full font-semibold shadow-lg shadow-brandPurple/50 transition hover:-translate-y-0.5 hover:shadow-xl text-sm flex items-center justify-center whitespace-nowrap"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Novo Produto
          </button>
        </div>
      </div>

      {/* Listagem de produtos */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <svg className="mx-auto h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
          <p className="text-lg font-medium text-gray-900 mb-2">Nenhum produto encontrado</p>
          <p className="text-sm text-gray-500 mb-4">Comece criando seu primeiro produto!</p>
          <button
            onClick={() => navigate('/painel-vendedor/produtos/novo')}
            className="px-4 py-2 bg-brandPurple text-white rounded-lg hover:bg-brandPurpleDark transition-colors text-sm font-medium"
          >
            Criar Primeiro Produto
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="rounded-3xl bg-white p-6 text-center shadow-2xl shadow-brandPurple/30 transition hover:-translate-y-1 relative"
            >
              {/* Ícones de ação no canto superior direito */}
              <div className="absolute top-4 right-4 flex space-x-2">
                <button
                  onClick={() => handleEdit(product.id)}
                  className="p-2 text-brandPurple hover:text-brandPurpleDark hover:bg-purple-50 rounded-full transition-colors shadow-md"
                  title="Editar produto"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => handleDelete(product.id, product.name)}
                  disabled={isDeleting[product.id]}
                  className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                  title="Excluir produto"
                >
                  {isDeleting[product.id] ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Conteúdo do card */}
              <div className="mt-8">
                <h3 className="text-xl font-semibold text-slate-900 mb-2 line-clamp-2">
                  {product.name}
                </h3>
                <p className="text-xs text-slate-500 mb-2 font-mono">
                  ID: {product.id}
                </p>
                {product.description && (
                  <p className="text-sm text-slate-500 mb-3 line-clamp-2">
                    {product.description}
                  </p>
                )}
                <p className="mt-2 text-lg font-bold text-brandPurple mb-3">
                  {formatPrice(product.price)}
                </p>
                {product.type && (
                  <span className="inline-block px-3 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full mb-3">
                    {product.type}
                  </span>
                )}
                {product.createdAt && (
                  <p className="text-xs text-gray-400 mt-3">
                    Criado em: {new Date(product.createdAt).toLocaleDateString('pt-BR')}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyProductsTab;

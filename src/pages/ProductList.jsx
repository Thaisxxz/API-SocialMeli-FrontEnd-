import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getActiveProducts, searchProductsByName } from '../services/api';

function ProductList() {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Carrega produtos ativos ao montar o componente
  useEffect(() => {
    loadActiveProducts();
  }, []);

  const loadActiveProducts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getActiveProducts();
      setProducts(response.data || []);
    } catch (err) {
      console.error('Erro ao carregar produtos:', err);
      setError('Erro ao carregar produtos. Tente novamente.');
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Busca produtos por nome quando o usuário digita
  useEffect(() => {
    const searchProducts = async () => {
      if (searchTerm.trim() === '') {
        // Se o campo de busca estiver vazio, carrega produtos ativos
        loadActiveProducts();
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const response = await searchProductsByName(searchTerm.trim());
        setProducts(response.data || []);
      } catch (err) {
        console.error('Erro ao buscar produtos:', err);
        setError('Erro ao buscar produtos. Tente novamente.');
        setProducts([]);
      } finally {
        setIsLoading(false);
      }
    };

    // Debounce: aguarda 500ms após o usuário parar de digitar
    const timeoutId = setTimeout(() => {
      searchProducts();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(price);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Cabeçalho com botão Novo Produto */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-3xl font-bold text-gray-900">Produtos</h1>
          <Link
            to="/produtos/novo"
            className="inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brandPurple hover:bg-brandPurpleDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple transition-colors"
          >
            Novo Produto
          </Link>
        </div>

        {/* Campo de busca */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Buscar produtos por nome..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-brandPurple focus:border-brandPurple sm:text-sm"
          />
        </div>

        {/* Mensagem de erro */}
        {error && (
          <div className="mb-4 rounded-md bg-red-50 p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="text-center py-12">
            <p className="text-gray-600">Carregando produtos...</p>
          </div>
        )}

        {/* Lista de produtos */}
        {!isLoading && products.length === 0 && !error && (
          <div className="text-center py-12">
            <p className="text-gray-600">
              {searchTerm.trim() 
                ? 'Nenhum produto encontrado com esse nome.' 
                : 'Nenhum produto ativo encontrado.'}
            </p>
          </div>
        )}

        {/* Grid de cards */}
        {!isLoading && products.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                    {product.name}
                  </h3>
                  <p className="text-2xl font-bold text-brandPurple mb-3">
                    {formatPrice(product.price)}
                  </p>
                  <p className="text-sm text-gray-600 line-clamp-3">
                    {product.description || 'Sem descrição'}
                  </p>
                  {product.type && (
                    <span className="inline-block mt-3 px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                      {product.type}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductList;

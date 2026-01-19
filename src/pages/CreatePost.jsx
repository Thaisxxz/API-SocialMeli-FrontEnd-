import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getActiveProducts, createPost } from '../services/api';

function CreatePost() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentProfile, setCurrentProfile] = useState(null);
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState({
    productId: '',
    title: '',
    description: '',
    discount: '',
    isPromo: false,
    imageUrl: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  // Se veio do ProductForm com productId no state, preenche automaticamente
  useEffect(() => {
    if (location.state?.productId) {
      setFormData(prev => ({
        ...prev,
        productId: location.state.productId.toString(),
      }));
    }
  }, [location.state]);

  const loadData = async () => {
    // Verifica se o perfil atual é SELLER
    const profileStr = localStorage.getItem('current_profile');
    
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

    // 1. Carregue os produtos do vendedor
    await loadProducts(profile.id);
  };

  const loadProducts = async (sellerProfileId) => {
    setIsLoadingProducts(true);
    try {
      // Como não há rota específica para produtos do vendedor, vamos buscar todos os produtos ativos
      // e filtrar no front (ou podemos usar uma lógica diferente se necessário)
      // Nota: O Swagger tem /products/active, vamos usar isso e filtrar se necessário
      const response = await getActiveProducts();
      const allProducts = response.data || [];
      
      // Por enquanto, vamos mostrar todos os produtos ativos
      // Em uma implementação real, você precisaria de uma rota que retorne produtos do vendedor específico
      // ou filtrar por algum campo que identifique o dono do produto
      setProducts(allProducts);
    } catch (err) {
      console.error('Erro ao carregar produtos:', err);
      setErrors({ products: 'Erro ao carregar produtos. Tente novamente.' });
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    
    // Limpa o erro do campo quando o usuário começa a digitar
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // productId é obrigatório conforme PostCreateDTO
    if (!formData.productId) {
      newErrors.productId = 'Produto é obrigatório';
    }

    if (!formData.title || !formData.title.trim()) {
      newErrors.title = 'Título é obrigatório';
    }

    if (!formData.description || !formData.description.trim()) {
      newErrors.description = 'Descrição é obrigatória';
    }

    // Se for promoção, valida o desconto
    if (formData.isPromo) {
      if (!formData.discount) {
        newErrors.discount = 'Desconto é obrigatório para promoções';
      } else {
        const discount = parseFloat(formData.discount);
        if (isNaN(discount) || discount < 0 || discount > 100) {
          newErrors.discount = 'Desconto deve ser um número entre 0 e 100';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // 3. Monte o objeto PostCreateDTO
      const postData = {
        productId: parseInt(formData.productId, 10),
        title: formData.title.trim(),
        description: formData.description.trim(),
        profileId: currentProfile.id, // O profileId é o do vendedor logado (current_profile)
        isPromo: formData.isPromo,
      };

      // Adiciona campos opcionais se preenchidos
      if (formData.discount) {
        postData.discount = parseFloat(formData.discount);
      }

      if (formData.imageUrl && formData.imageUrl.trim()) {
        postData.imageUrl = formData.imageUrl.trim();
      }

      // Envie para POST /posts
      await createPost(postData);
      
      // 4. Sucesso: Redirecione para a lista de 'Meus Posts'
      navigate('/meus-posts');
    } catch (error) {
      console.error('Erro ao criar post:', error);
      
      // Trata erros da API
      if (error.response?.data) {
        const errorMessage = typeof error.response.data === 'string' 
          ? error.response.data 
          : error.response.data.message || 'Erro ao criar post';
        
        setErrors({ submit: errorMessage });
      } else {
        setErrors({ submit: 'Erro ao criar post. Tente novamente.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!currentProfile || currentProfile.type !== 'SELLER') {
    return null; // Será redirecionado
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Novo Post</h1>
          <p className="mt-2 text-sm text-gray-600">
            Crie um post para promover seus produtos
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white shadow-md rounded-lg px-6 py-8">
          {errors.submit && (
            <div className="mb-6 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{errors.submit}</p>
            </div>
          )}

          {errors.products && (
            <div className="mb-6 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{errors.products}</p>
            </div>
          )}

          <div className="space-y-6">
            {/* Select de Produto */}
            <div>
              <label htmlFor="productId" className="block text-sm font-medium text-gray-700">
                Produto <span className="text-red-500">*</span>
              </label>
              {isLoadingProducts ? (
                <div className="mt-1 text-sm text-gray-500">Carregando produtos...</div>
              ) : (
                <>
                  <select
                    id="productId"
                    name="productId"
                    required
                    value={formData.productId}
                    onChange={handleChange}
                    className={`mt-1 appearance-none relative block w-full px-3 py-2 border ${
                      errors.productId ? 'border-red-300' : 'border-gray-300'
                    } text-gray-900 rounded-md focus:outline-none focus:ring-brandPurple focus:border-brandPurple sm:text-sm bg-white`}
                  >
                    <option value="">Selecione um produto</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} - {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(product.price)}
                      </option>
                    ))}
                  </select>
                  {errors.productId && (
                    <p className="mt-1 text-sm text-red-600">{errors.productId}</p>
                  )}
                  {products.length === 0 && (
                    <p className="mt-1 text-sm text-gray-500">
                      Nenhum produto ativo encontrado. Crie produtos primeiro.
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Título */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                Título <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                value={formData.title}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-3 py-2 border ${
                  errors.title ? 'border-red-300' : 'border-gray-300'
                } placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-brandPurple focus:border-brandPurple sm:text-sm`}
                placeholder="Digite o título do post"
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600">{errors.title}</p>
              )}
            </div>

            {/* Descrição */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Descrição <span className="text-red-500">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                required
                rows={4}
                value={formData.description}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-3 py-2 border ${
                  errors.description ? 'border-red-300' : 'border-gray-300'
                } placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-brandPurple focus:border-brandPurple sm:text-sm`}
                placeholder="Digite a descrição do post"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600">{errors.description}</p>
              )}
            </div>

            {/* Checkbox É Promoção */}
            <div className="flex items-center">
              <input
                id="isPromo"
                name="isPromo"
                type="checkbox"
                checked={formData.isPromo}
                onChange={handleChange}
                className="h-4 w-4 text-brandPurple focus:ring-brandPurple border-gray-300 rounded"
              />
              <label htmlFor="isPromo" className="ml-2 block text-sm text-gray-700">
                É Promoção?
              </label>
            </div>

            {/* Desconto (mostra apenas se for promoção) */}
            {formData.isPromo && (
              <div>
                <label htmlFor="discount" className="block text-sm font-medium text-gray-700">
                  Desconto (%) <span className="text-red-500">*</span>
                </label>
                <input
                  id="discount"
                  name="discount"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.discount}
                  onChange={handleChange}
                  className={`mt-1 appearance-none relative block w-full px-3 py-2 border ${
                    errors.discount ? 'border-red-300' : 'border-gray-300'
                  } placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-brandPurple focus:border-brandPurple sm:text-sm`}
                  placeholder="Ex: 15.5"
                />
                {errors.discount && (
                  <p className="mt-1 text-sm text-red-600">{errors.discount}</p>
                )}
              </div>
            )}

            {/* URL da Imagem (opcional) */}
            <div>
              <label htmlFor="imageUrl" className="block text-sm font-medium text-gray-700">
                URL da Imagem (opcional)
              </label>
              <input
                id="imageUrl"
                name="imageUrl"
                type="url"
                value={formData.imageUrl}
                onChange={handleChange}
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-brandPurple focus:border-brandPurple sm:text-sm"
                placeholder="https://exemplo.com/imagem.jpg"
              />
            </div>
          </div>

          <div className="mt-8 flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/meus-posts')}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isLoadingProducts}
              className="flex-1 px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brandPurple hover:bg-brandPurpleDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Criando post...' : 'Criar Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreatePost;

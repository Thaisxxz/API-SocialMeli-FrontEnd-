import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProduct } from '../../services/api';
import CategorySelector from '../../components/CategorySelector';

function ProductForm() {
  const navigate = useNavigate();
  const [currentProfile, setCurrentProfile] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    description: '',
    price: '',
    categoryId: null,
  });
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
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
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    
    // Limpa o erro do campo quando o usuário começa a digitar
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  // 1. Integração: Importe e use o CategorySelector para preencher o campo categoryId
  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setFormData((prev) => ({
      ...prev,
      categoryId: category ? category.id : null,
    }));
    
    if (errors.categoryId) {
      setErrors((prev) => ({
        ...prev,
        categoryId: '',
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    }

    if (!formData.type.trim()) {
      newErrors.type = 'Tipo é obrigatório';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Descrição é obrigatória';
    }

    if (!formData.price) {
      newErrors.price = 'Preço é obrigatório';
    } else {
      const price = parseFloat(formData.price);
      if (isNaN(price) || price <= 0) {
        newErrors.price = 'Preço deve ser um número maior que zero';
      }
    }

    if (!formData.categoryId) {
      newErrors.categoryId = 'Categoria é obrigatória';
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
      // 3. Ao salvar, envie para POST /products
      const productData = {
        name: formData.name.trim(),
        type: formData.type.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        categoryId: formData.categoryId,
      };

      const response = await createProduct(productData);
      const createdProduct = response.data;

      // 4. Após salvar, pergunte ao usuário (alert/confirm): 'Produto criado! Deseja criar um Post para ele agora?'
      const wantsToCreatePost = window.confirm(
        `Produto criado com sucesso!\n\nID do Produto: ${createdProduct.id}\nNome: ${createdProduct.name}\n\nDeseja criar um Post para ele agora?`
      );

      if (wantsToCreatePost) {
        // Se sim: redirecione para /painel-vendedor/posts/novo levando o ID do produto recém-criado no state da navegação
        navigate('/painel-vendedor/posts/novo', {
          state: { productId: createdProduct.id, productName: createdProduct.name }
        });
      } else {
        // Se não: volte para a lista de 'Meus Produtos'
        navigate('/painel-vendedor');
      }
    } catch (error) {
      console.error('Erro ao criar produto:', error);
      
      // Trata erros da API
      if (error.response?.data) {
        const errorMessage = typeof error.response.data === 'string' 
          ? error.response.data 
          : error.response.data.message || 'Erro ao criar produto';
        
        setErrors({ submit: errorMessage });
      } else {
        setErrors({ submit: 'Erro ao criar produto. Tente novamente.' });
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
          <h1 className="text-3xl font-bold text-gray-900">Novo Produto</h1>
          <p className="mt-2 text-sm text-gray-600">
            Crie um produto antes de criar um post para promovê-lo
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white shadow-2xl shadow-brandPurple/30 rounded-3xl px-6 py-8">
          {errors.submit && (
            <div className="mb-6 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{errors.submit}</p>
            </div>
          )}

          <div className="space-y-6">
            {/* 2. Os outros campos são: Nome, Tipo, Descrição e Preço */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Nome do Produto <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-3 py-2 border ${
                  errors.name ? 'border-red-300' : 'border-gray-300'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition`}
                placeholder="Digite o nome do produto"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700">
                Tipo <span className="text-red-500">*</span>
              </label>
              <input
                id="type"
                name="type"
                type="text"
                required
                value={formData.type}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-3 py-2 border ${
                  errors.type ? 'border-red-300' : 'border-gray-300'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition`}
                placeholder="Digite o tipo do produto"
              />
              {errors.type && (
                <p className="mt-1 text-sm text-red-600">{errors.type}</p>
              )}
            </div>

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
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition`}
                placeholder="Digite a descrição do produto"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600">{errors.description}</p>
              )}
            </div>

            <div>
              <label htmlFor="price" className="block text-sm font-medium text-gray-700">
                Preço <span className="text-red-500">*</span>
              </label>
              <input
                id="price"
                name="price"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={formData.price}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-3 py-2 border ${
                  errors.price ? 'border-red-300' : 'border-gray-300'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition`}
                placeholder="0.00"
              />
              {errors.price && (
                <p className="mt-1 text-sm text-red-600">{errors.price}</p>
              )}
            </div>

            {/* 1. Integração: Use o CategorySelector para preencher o campo categoryId */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Categoria <span className="text-red-500">*</span>
              </label>
              <CategorySelector
                value={selectedCategory}
                onChange={handleCategoryChange}
                error={errors.categoryId}
                required
              />
              {errors.categoryId && (
                <p className="mt-1 text-sm text-red-600">{errors.categoryId}</p>
              )}
            </div>
          </div>

          <div className="mt-8 flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/painel-vendedor')}
              className="flex-1 px-6 py-2.5 border border-slate-200 rounded-full shadow-md shadow-gray-200/40 text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple transition hover:-translate-y-0.5"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-6 py-2.5 border border-transparent rounded-full shadow-lg shadow-brandPurple/50 text-sm font-semibold text-white bg-brandPurple hover:bg-brandPurpleDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple disabled:opacity-50 disabled:cursor-not-allowed transition hover:-translate-y-0.5 hover:shadow-xl"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar Produto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProductForm;

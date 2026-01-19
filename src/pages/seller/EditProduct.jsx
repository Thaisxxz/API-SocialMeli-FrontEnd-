import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getProductById, updateProduct } from '../../services/api';
import UpdateButton from '../../components/UpdateButton';

function EditProduct() {
  const navigate = useNavigate();
  // 1. Receba o ID pelo useParams
  const { id } = useParams();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadProduct();
  }, [id]);

  const loadProduct = async () => {
    setIsLoading(true);
    try {
      // 2. Busque os dados atuais do produto (GET /products/{id}) para preencher o formulário
      const response = await getProductById(id);
      const product = response.data;
      
      setFormData({
        name: product.name || '',
        description: product.description || '',
        price: product.price?.toString() || '',
      });
    } catch (err) {
      console.error('Erro ao carregar produto:', err);
      setErrors({ submit: 'Erro ao carregar produto. Tente novamente.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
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
      // 4. Ao salvar, use PUT /products/{id}
      const productData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price),
      };

      await updateProduct(id, productData);
      navigate('/painel-vendedor');
    } catch (error) {
      console.error('Erro ao atualizar produto:', error);
      
      if (error.response?.data) {
        const errorMessage = typeof error.response.data === 'string' 
          ? error.response.data 
          : error.response.data.message || 'Erro ao atualizar produto';
        
        setErrors({ submit: errorMessage });
      } else {
        setErrors({ submit: 'Erro ao atualizar produto. Tente novamente.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brandPurple"></div>
            <p className="mt-4 text-gray-600">Carregando produto...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Editar Produto</h1>
            <p className="mt-2 text-sm text-gray-600">
              Atualize os dados do produto
            </p>
          </div>
          <UpdateButton 
            onClick={(e) => {
              e.preventDefault();
              const form = document.querySelector('form');
              if (form) {
                form.requestSubmit();
              }
            }}
            disabled={isSubmitting}
          />
        </div>

        <form onSubmit={handleSubmit} className="bg-white shadow-2xl shadow-brandPurple/30 rounded-3xl px-6 py-8">
          {errors.submit && (
            <div className="mb-6 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{errors.submit}</p>
            </div>
          )}

          <div className="space-y-6">
            {/* 3. Permita alterar Nome */}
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

            {/* 3. Permita alterar Descrição */}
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

            {/* 3. Permita alterar Preço */}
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
              {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditProduct;

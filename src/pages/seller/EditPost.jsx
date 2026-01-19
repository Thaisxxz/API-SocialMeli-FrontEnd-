import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getPostById, updatePost } from '../../services/api';
import UpdateButton from '../../components/UpdateButton';

function EditPost() {
  const navigate = useNavigate();
  // 1. Receba o ID pelo useParams
  const { id } = useParams();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    discount: '',
    isPromo: false,
    imageUrl: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadPost();
  }, [id]);

  const loadPost = async () => {
    setIsLoading(true);
    try {
      // 2. Busque os dados do post (GET /posts/{id})
      const response = await getPostById(id);
      const post = response.data;
      
      // 3. Preencha o formulário
      setFormData({
        title: post.title || '',
        description: post.description || '',
        discount: post.discount?.toString() || '',
        isPromo: post.isPromo || false,
        imageUrl: post.imageUrl || '',
      });
    } catch (err) {
      console.error('Erro ao carregar post:', err);
      setErrors({ submit: 'Erro ao carregar post. Tente novamente.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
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

    if (!formData.title.trim()) {
      newErrors.title = 'Título é obrigatório';
    }

    if (!formData.description.trim()) {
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
      // 4. Ao salvar, use PUT /posts/update/{id}
      const postData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        isPromo: formData.isPromo,
      };

      // Adiciona desconto se for promoção
      if (formData.isPromo && formData.discount) {
        postData.discount = parseFloat(formData.discount);
      }

      // Adiciona imageUrl se preenchido
      if (formData.imageUrl && formData.imageUrl.trim()) {
        postData.imageUrl = formData.imageUrl.trim();
      }

      await updatePost(id, postData);
      navigate('/painel-vendedor', { state: { activeTab: 'posts' } });
    } catch (error) {
      console.error('Erro ao atualizar post:', error);
      
      if (error.response?.data) {
        const errorMessage = typeof error.response.data === 'string' 
          ? error.response.data 
          : error.response.data.message || 'Erro ao atualizar post';
        
        setErrors({ submit: errorMessage });
      } else {
        setErrors({ submit: 'Erro ao atualizar post. Tente novamente.' });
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
            <p className="mt-4 text-gray-600">Carregando post...</p>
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
            <h1 className="text-3xl font-bold text-gray-900">Editar Post</h1>
            <p className="mt-2 text-sm text-gray-600">
              Atualize os dados do post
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
            {/* 3. Permita alterar Título */}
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
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition`}
                placeholder="Digite o título do post"
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600">{errors.title}</p>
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
                placeholder="Digite a descrição do post"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600">{errors.description}</p>
              )}
            </div>

            {/* 3. Checkbox de Promoção */}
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

            {/* 3. Permita alterar Preço Promocional (Desconto) - aparece apenas se for promoção */}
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
                  } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition`}
                  placeholder="Ex: 15.5"
                />
                {errors.discount && (
                  <p className="mt-1 text-sm text-red-600">{errors.discount}</p>
                )}
              </div>
            )}

            {/* Campo de URL da imagem */}
            <div>
              <label htmlFor="imageUrl" className="block text-sm font-medium text-gray-700">
                URL da Imagem
              </label>
              <input
                id="imageUrl"
                name="imageUrl"
                type="url"
                value={formData.imageUrl}
                onChange={handleChange}
                className="mt-1 appearance-none relative block w-full px-5 py-3 border border-slate-200 placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition"
                placeholder="https://exemplo.com/imagem.jpg"
              />
              {formData.imageUrl && (
                <div className="mt-2">
                  <img
                    src={formData.imageUrl}
                    alt="Preview"
                    className="max-w-xs h-32 object-cover rounded-md border border-gray-300"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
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

export default EditPost;

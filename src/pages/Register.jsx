import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUser } from '../services/api';

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    nickname: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConflictError, setIsConflictError] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    
    // 1. Validação de Admin: Verifica se o nickname é exatamente 'admin' (case-insensitive)
    if (name === 'nickname') {
      const lowerValue = value.toLowerCase().trim();
      if (lowerValue === 'admin') {
        setErrors((prev) => ({
          ...prev,
          nickname: 'Nome reservado',
        }));
      } else if (errors.nickname === 'Nome reservado') {
        // Limpa o erro se não for mais 'admin'
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors.nickname;
          return newErrors;
        });
      }
    }
    
    // Limpa o erro do campo quando o usuário começa a digitar (exceto se for erro de admin)
    if (errors[name] && errors[name] !== 'Nome reservado') {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
    
    // Limpa o erro de conflito quando o usuário começa a digitar
    if (isConflictError) {
      setIsConflictError(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Validação de campos obrigatórios
    if (!formData.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email é obrigatório';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    if (!formData.nickname.trim()) {
      newErrors.nickname = 'Nickname é obrigatório';
    } else if (formData.nickname.toLowerCase() === 'admin') {
      // 1. Validação de Admin: Mostre erro 'Nome reservado'
      newErrors.nickname = 'Nome reservado';
    } else if (formData.nickname.length < 6 || formData.nickname.length > 18) {
      newErrors.nickname = 'Nickname deve ter entre 6 e 18 caracteres';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Telefone é obrigatório';
    } else if (!/^\(?\d{2}\)?[\s-]?\d{4,5}-?\d{4}$/.test(formData.phone)) {
      newErrors.phone = 'Telefone inválido. Use o formato: (XX) XXXXX-XXXX';
    }

    if (!formData.password) {
      newErrors.password = 'Senha é obrigatória';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Senha deve ter no mínimo 6 caracteres';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirmação de senha é obrigatória';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'As senhas não coincidem';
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
    setIsConflictError(false);
    setErrors({});

    try {
      // Prepara os dados para enviar
      const userData = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        nickname: formData.nickname.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      };

      console.log('Enviando dados do usuário:', { ...userData, password: '***', confirmPassword: '***' });
      
      const response = await createUser(userData);
      console.log('Usuário criado com sucesso:', response);
      
      // Redireciona para a página de login após sucesso
      navigate('/');
    } catch (error) {
      console.error('Erro ao cadastrar usuário:', error);
      console.error('Detalhes do erro:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        code: error.code,
      });
      
      // Tratamento de erros de rede/conexão
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        setErrors({ 
          submit: 'Erro de conexão. Verifique se o servidor backend está rodando em http://localhost:8080'
        });
        return;
      }
      
      // Tratamento de erro 403 (CORS/Forbidden)
      if (error.response?.status === 403) {
        const errorMsg = error.response?.data || error.message;
        if (typeof errorMsg === 'string' && errorMsg.includes('CORS')) {
          setErrors({ 
            submit: 'Erro de CORS: O backend está bloqueando a requisição. É necessário configurar CORS no backend para permitir requisições do frontend. Verifique a configuração do servidor backend.'
          });
        } else {
          setErrors({ 
            submit: `Acesso negado (403): ${errorMsg || 'Você não tem permissão para realizar esta ação.'}`
          });
        }
        return;
      }
      
      // 2. Tratamento de Duplicidade (Erro 409 ou erro SQL com constraint)
      // Verifica se é erro de telefone duplicado
      const errorMessage = error.response?.data || error.message || '';
      const errorString = typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage);
      
      // Detecta erro de telefone duplicado (pela constraint ou mensagem)
      const isPhoneError = errorString.includes('UKexslcon9jmfy0xhclbtpf26vo') || 
                          (errorString.includes('Duplicate entry') && errorString.includes('phone')) ||
                          (error.response?.status === 409 && errorString.toLowerCase().includes('telefone'));
      
      if (isPhoneError) {
        setIsConflictError(true);
        setErrors({ 
          submit: 'Este telefone já está cadastrado em nossa base. Por favor, use outro número ou faça login se já possui uma conta.',
          phone: 'Este telefone já está em uso. Tente outro número ou faça login.',
        });
      } 
      // Detecta erro de email duplicado
      else if (errorString.includes('Duplicate entry') && errorString.includes('email') ||
               (error.response?.status === 409 && errorString.toLowerCase().includes('email'))) {
        setIsConflictError(true);
        setErrors({ 
          submit: 'Este email já está cadastrado em nossa base. Por favor, use outro email ou faça login se já possui uma conta.',
          email: 'Este email já está em uso. Tente outro email ou faça login.',
        });
      }
      // Detecta erro de nickname duplicado
      else if (errorString.includes('Duplicate entry') && errorString.includes('nickname') ||
               (error.response?.status === 409 && errorString.toLowerCase().includes('nickname'))) {
        setIsConflictError(true);
        setErrors({ 
          submit: 'Este nickname já está cadastrado em nossa base. Por favor, escolha outro nickname ou faça login se já possui uma conta.',
          nickname: 'Este nickname já está em uso. Escolha outro nickname ou faça login.',
        });
      }
      // Tratamento genérico de erro 409 (Conflict)
      else if (error.response?.status === 409) {
        setIsConflictError(true);
        setErrors({ 
          submit: 'Este registro já existe em nossa base. Verifique se o email, telefone ou nickname já estão cadastrados. Se for você, faça login.',
          nickname: true,
          email: true,
          phone: true,
        });
      } else if (error.response?.status === 400) {
        // Erro de validação (400)
        const errorMessage = typeof error.response.data === 'string' 
          ? error.response.data 
          : error.response.data.message || 'Dados inválidos. Verifique os campos preenchidos.';
        
        setErrors({ submit: errorMessage });
      } else if (error.response?.data) {
        const errorMessage = typeof error.response.data === 'string' 
          ? error.response.data 
          : error.response.data.message || 'Erro ao cadastrar usuário';
        
        setErrors({ submit: errorMessage });
      } else {
        setErrors({ submit: `Erro ao cadastrar usuário: ${error.message || 'Tente novamente.'}` });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Criar Conta
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Preencha os dados para se cadastrar
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {/* Mensagem de erro amigável */}
          {errors.submit && (
            <div className="rounded-2xl bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200 shadow-lg p-5">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div className="ml-3 flex-1">
                  <h3 className="text-sm font-semibold text-red-800 mb-1">
                    Ops! Algo deu errado
                  </h3>
                  <p className="text-sm text-red-700 leading-relaxed">
                    {errors.submit}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Nome
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-5 py-3 border ${
                  errors.name ? 'border-red-300' : 'border-slate-200'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple focus:z-10 sm:text-sm transition`}
                placeholder="Seu nome completo"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-5 py-3 border ${
                  errors.email || isConflictError ? 'border-red-500' : errors.email ? 'border-red-300' : 'border-slate-200'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple focus:z-10 sm:text-sm transition`}
                placeholder="seu@email.com"
              />
              {errors.email && typeof errors.email === 'string' && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="nickname" className="block text-sm font-medium text-gray-700">
                Nickname
              </label>
              <input
                id="nickname"
                name="nickname"
                type="text"
                required
                value={formData.nickname}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-5 py-3 border ${
                  errors.nickname || isConflictError ? 'border-red-500' : errors.nickname ? 'border-red-300' : 'border-slate-200'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple focus:z-10 sm:text-sm transition`}
                placeholder="seu_nickname (6-18 caracteres)"
              />
              {errors.nickname && typeof errors.nickname === 'string' && (
                <p className="mt-1 text-sm text-red-600">{errors.nickname}</p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                Telefone
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                value={formData.phone}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-5 py-3 border ${
                  errors.phone || isConflictError ? 'border-red-500' : errors.phone ? 'border-red-300' : 'border-slate-200'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple focus:z-10 sm:text-sm transition`}
                placeholder="(XX) XXXXX-XXXX"
              />
              {errors.phone && typeof errors.phone === 'string' && (
                <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Senha
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-5 py-3 border ${
                  errors.password ? 'border-red-300' : 'border-slate-200'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple focus:z-10 sm:text-sm transition`}
                placeholder="Mínimo 6 caracteres"
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                Confirmar Senha
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                className={`mt-1 appearance-none relative block w-full px-5 py-3 border ${
                  errors.confirmPassword ? 'border-red-300' : 'border-slate-200'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple focus:z-10 sm:text-sm transition`}
                placeholder="Confirme sua senha"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
              )}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative w-full flex justify-center py-3 px-6 border border-transparent text-sm font-semibold rounded-full text-white bg-gradient-brand shadow-lg shadow-brandPurple/50 hover:shadow-xl hover:shadow-brandPurple/50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple disabled:opacity-50 disabled:cursor-not-allowed transition hover:-translate-y-0.5"
            >
              {isSubmitting ? 'Cadastrando...' : 'Cadastrar'}
            </button>
          </div>

          <div className="text-center">
            <p className="text-sm text-gray-600">
              Já tem uma conta?{' '}
              <a href="/" className="font-medium text-brandPurple hover:text-brandPurpleDark transition-colors">
                Fazer login
              </a>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Register;

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login } from '../services/api';

function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nickname: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    // Limpa erro geral
    if (errors.submit) {
      setErrors((prev) => ({
        ...prev,
        submit: '',
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.nickname.trim()) {
      newErrors.nickname = 'Nickname é obrigatório';
    } else {
      // Validação de tamanho mínimo (exceto para admin)
      const isAdmin = formData.nickname.trim().toLowerCase() === 'admin';
      if (!isAdmin && formData.nickname.length < 6) {
        newErrors.nickname = 'Nickname deve ter no mínimo 6 caracteres';
      }
    }

    if (!formData.password) {
      newErrors.password = 'Senha é obrigatória';
    } else {
      // Validação de tamanho mínimo (exceto para admin)
      const isAdmin = formData.nickname.trim().toLowerCase() === 'admin';
      if (!isAdmin && formData.password.length < 6) {
        newErrors.password = 'Senha deve ter no mínimo 6 caracteres';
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
      const nickname = formData.nickname.trim();
      const password = formData.password;

      // 1. No submit do formulário, antes de chamar a API:
      // Verifique se o nickname é exatamente 'admin' e a senha 'admin'
      const isAdmin = nickname.toLowerCase() === 'admin' && password === 'admin';

      if (isAdmin) {
        // 2. Se for Admin:
        // Defina localStorage.setItem('isAdmin', 'true')
        localStorage.setItem('isAdmin', 'true');
        
        // Redirecione para /admin/dashboard (não chame a API)
        navigate('/admin/dashboard');
        return;
      }

      // 3. Se não for Admin:
      // Garanta que isAdmin seja removido do localStorage
      localStorage.removeItem('isAdmin');

      // Siga o fluxo normal (API /users/login -> /selecao-perfil)
      const loginData = {
        nickname: nickname,
        password: password,
      };

      const response = await login(loginData);
      
      // Salva o UserResponseDTO no localStorage
      const userData = response.data;
      localStorage.setItem('user_data', JSON.stringify(userData));
      
      // Redireciona para a seleção de perfil
      navigate('/selecao-perfil');
    } catch (error) {
      console.error('Erro ao fazer login:', error);
      
      // Trata erros da API
      if (error.response) {
        const status = error.response.status;
        let errorMessage = 'Erro ao fazer login. Tente novamente.';
        
        if (status === 401 || status === 404) {
          errorMessage = 'Nickname ou senha inválidos. Verifique suas credenciais.';
        } else if (status === 400) {
          errorMessage = error.response.data || 'Dados de login inválidos.';
        } else if (error.response.data) {
          errorMessage = typeof error.response.data === 'string' 
            ? error.response.data 
            : error.response.data.message || errorMessage;
        }
        
        setErrors({ submit: errorMessage });
      } else {
        setErrors({ submit: 'Erro de conexão. Verifique sua internet e tente novamente.' });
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
            Entrar na sua conta
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Digite suas credenciais para acessar
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {errors.submit && (
            <div className="rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{errors.submit}</p>
            </div>
          )}

          <div className="space-y-4">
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
                  errors.nickname ? 'border-red-300' : 'border-slate-200'
                } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple focus:z-10 sm:text-sm transition`}
                placeholder="Seu nickname"
                autoComplete="username"
              />
              {errors.nickname && (
                <p className="mt-1 text-sm text-red-600">{errors.nickname}</p>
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
                placeholder="Sua senha"
                autoComplete="current-password"
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password}</p>
              )}
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative w-full flex justify-center py-3 px-6 border border-transparent text-sm font-semibold rounded-full text-white bg-gradient-brand shadow-lg shadow-brandPurple/50 hover:shadow-xl hover:shadow-brandPurple/50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple disabled:opacity-50 disabled:cursor-not-allowed transition hover:-translate-y-0.5"
            >
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </button>
          </div>

          <div className="text-center">
            <p className="text-sm text-gray-600">
              Não tem uma conta?{' '}
              <Link to="/cadastro" className="font-medium text-brandPurple hover:text-brandPurpleDark transition-colors">
                Criar conta
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Login;

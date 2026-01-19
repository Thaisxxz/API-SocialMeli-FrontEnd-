import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MyProductsTab from '../components/seller/MyProductsTab';

function MeusProdutos() {
  const navigate = useNavigate();
  const [currentProfile, setCurrentProfile] = useState(null);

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

    // Redireciona automaticamente para o painel do vendedor
    // Esta página não é mais necessária como tela inicial
    navigate('/painel-vendedor', { replace: true });
  }, [navigate]);

  if (!currentProfile || currentProfile.type !== 'SELLER') {
    return null; // Será redirecionado
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Cabeçalho */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Meus Produtos</h1>
              <p className="text-sm text-gray-600 mt-2">
                Gerencie seus produtos e crie novos anúncios
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => navigate('/painel-vendedor')}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple transition-colors cursor-pointer"
                type="button"
              >
                Painel do Vendedor
              </button>
              <button
                onClick={() => navigate('/painel-vendedor/produtos/novo')}
                className="px-5 py-2 bg-brandPurple text-white rounded-lg hover:bg-brandPurpleDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple transition-all shadow-md hover:shadow-lg text-sm font-semibold flex items-center cursor-pointer"
                type="button"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Novo Produto
              </button>
            </div>
          </div>
        </div>

        {/* Conteúdo - Usa o componente MyProductsTab */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200">
          <div className="p-6">
            <MyProductsTab />
          </div>
        </div>
      </div>
    </div>
  );
}

export default MeusProdutos;

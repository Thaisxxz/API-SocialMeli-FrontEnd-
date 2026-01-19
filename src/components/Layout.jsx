import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';

function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [currentProfile, setCurrentProfile] = useState(null);
  
  // Páginas onde o menu não deve aparecer
  const isLoginPage = location.pathname === '/login';
  const isRegisterPage = location.pathname === '/cadastro';
  const shouldHideMenu = isLoginPage || isRegisterPage;

  // Lê o current_profile do localStorage e reage a mudanças
  useEffect(() => {
    const loadProfile = () => {
      const profileStr = localStorage.getItem('current_profile');
      if (profileStr) {
        try {
          const profile = JSON.parse(profileStr);
          setCurrentProfile(profile);
        } catch (error) {
          console.error('Erro ao ler perfil do localStorage:', error);
          setCurrentProfile(null);
        }
      } else {
        setCurrentProfile(null);
      }
    };

    // Carrega o perfil inicialmente
    loadProfile();

    // Listener para mudanças no localStorage (entre abas/janelas)
    const handleStorageChange = (e) => {
      if (e.key === 'current_profile' || e.key === null) {
        loadProfile();
      }
    };

    // Listener para custom event (mudanças na mesma aba)
    const handleProfileChange = () => {
      loadProfile();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('profileChanged', handleProfileChange);
    
    // Verifica mudanças periodicamente (para mudanças na mesma aba)
    const interval = setInterval(loadProfile, 500);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('profileChanged', handleProfileChange);
      clearInterval(interval);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user_data');
    localStorage.removeItem('current_profile');
    navigate('/login');
  };

  const isActiveLink = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {!shouldHideMenu && (
        <nav className="bg-white/90 backdrop-blur-sm shadow-lg border-b border-purple-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex">
                <div className="flex-shrink-0 flex items-center">
                  <Link 
                    to={currentProfile?.type === 'BUYER' ? '/timeline' : currentProfile?.type === 'SELLER' ? '/painel-vendedor' : '/'} 
                    className="text-2xl font-bold text-brandPurple hover:text-brandPurpleDark transition-colors"
                  >
                    SocialMeli
                  </Link>
                </div>
                <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                  {currentProfile?.type === 'BUYER' && (
                    <>
                      <Link
                        to="/timeline"
                        className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
                          isActiveLink('/timeline')
                            ? 'border-brandPurple text-brandPurple'
                            : 'border-transparent text-gray-600 hover:text-brandPurple hover:border-brandPurpleLight'
                        }`}
                      >
                        Timeline
                      </Link>
                      <Link
                        to="/vendedores"
                        className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
                          isActiveLink('/vendedores')
                            ? 'border-brandPurple text-brandPurple'
                            : 'border-transparent text-gray-600 hover:text-brandPurple hover:border-brandPurpleLight'
                        }`}
                      >
                        Vendedores
                      </Link>
                      <Link
                        to="/minhas-compras"
                        className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
                          isActiveLink('/minhas-compras')
                            ? 'border-brandPurple text-brandPurple'
                            : 'border-transparent text-gray-600 hover:text-brandPurple hover:border-brandPurpleLight'
                        }`}
                      >
                        Minhas Compras
                      </Link>
                    </>
                  )}
                  
                  {currentProfile?.type === 'SELLER' && (
                    <>
                      <Link
                        to="/painel-vendedor"
                        className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
                          isActiveLink('/painel-vendedor')
                            ? 'border-brandPurple text-brandPurple'
                            : 'border-transparent text-gray-600 hover:text-brandPurple hover:border-brandPurpleLight'
                        }`}
                      >
                        Painel do Vendedor
                      </Link>
                      <Link
                        to="/meus-posts"
                        className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
                          isActiveLink('/meus-posts')
                            ? 'border-brandPurple text-brandPurple'
                            : 'border-transparent text-gray-600 hover:text-brandPurple hover:border-brandPurpleLight'
                        }`}
                      >
                        Meus Posts
                      </Link>
                    </>
                  )}

                  {/* Link comum: Meu Perfil */}
                  {currentProfile && (
                    <Link
                      to="/meu-perfil"
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
                        isActiveLink('/meu-perfil')
                          ? 'border-brandPurple text-gray-900'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      Meu Perfil
                    </Link>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-4">
                {currentProfile ? (
                  <>
                    <Link
                      to="/selecao-perfil"
                      className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
                    >
                      Trocar Perfil
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="px-6 py-2.5 border border-transparent rounded-full shadow-lg shadow-red-600/40 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition hover:-translate-y-0.5 hover:shadow-xl cursor-pointer"
                      type="button"
                    >
                      Sair
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    className="px-6 py-2.5 border border-transparent rounded-full shadow-lg shadow-brandPurple/50 text-sm font-semibold text-white bg-brandPurple hover:bg-brandPurpleDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brandPurple transition hover:-translate-y-0.5 hover:shadow-xl"
                  >
                    Entrar
                  </Link>
                )}
              </div>
            </div>
          </div>
        </nav>
      )}
      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;

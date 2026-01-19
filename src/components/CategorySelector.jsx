import { useState, useEffect, useRef } from 'react';
import { searchCategoriesByName, createCategory } from '../services/api';

function CategorySelector({ value, onChange, error, required = false }) {
  const [searchText, setSearchText] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const wrapperRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Carrega a categoria selecionada quando value muda (vindo do componente pai)
  useEffect(() => {
    if (value && typeof value === 'object' && value.id) {
      setSelectedCategory(value);
      setSearchText(value.name || '');
    } else if (value && typeof value === 'string') {
      // Se value for apenas o nome, tenta buscar
      setSearchText(value);
    } else {
      setSelectedCategory(null);
      setSearchText('');
    }
  }, [value]);

  // 2. Use a rota GET /categories/search?name={texto} para buscar sugestões enquanto o usuário digita (debounce de 150ms)
  useEffect(() => {
    // Limpa o timer anterior
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Se não há texto, limpa sugestões
    if (!searchText.trim()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    // Se já tem uma categoria selecionada e o texto corresponde exatamente, não busca
    if (selectedCategory && selectedCategory.name.toLowerCase() === searchText.trim().toLowerCase()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    // Mostra a lista imediatamente quando começa a digitar
    setShowSuggestions(true);

    // Debounce reduzido para 150ms para resposta mais rápida
    debounceTimerRef.current = setTimeout(() => {
      performSearch(searchText.trim());
    }, 150);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchText, selectedCategory]);

  // Fecha a lista ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const performSearch = async (text) => {
    if (!text || text.length === 0) {
      setSuggestions([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await searchCategoriesByName(text);
      const categories = response.data || [];
      setSuggestions(categories);
      // Sempre mostra sugestões quando há resultados ou quando está buscando
      setShowSuggestions(true);
    } catch (err) {
      console.error('Erro ao buscar categorias:', err);
      setSuggestions([]);
      // Ainda mostra a lista para permitir criar nova categoria
      setShowSuggestions(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const newText = e.target.value;
    setSearchText(newText);
    
    // Se o texto mudou e não corresponde mais à categoria selecionada, limpa a seleção
    if (selectedCategory && selectedCategory.name.toLowerCase() !== newText.trim().toLowerCase()) {
      setSelectedCategory(null);
      // Limpa a seleção no componente pai quando o usuário digita algo diferente
      if (onChange) {
        onChange(null);
      }
    }
    
    // Mostra sugestões imediatamente quando começa a digitar (desde a primeira letra)
    if (newText.trim().length > 0) {
      setShowSuggestions(true);
      // Se tem pelo menos 1 caractere, já mostra a lista (mesmo que ainda esteja carregando)
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSelectCategory = (category) => {
    // 3. Ao clicar em um item, selecione-o (retorne o ID para o componente pai)
    setSelectedCategory(category);
    setSearchText(category.name);
    setShowSuggestions(false);
    setSuggestions([]);
    
    if (onChange) {
      onChange(category);
    }
  };

  const handleCreateNew = async () => {
    const categoryName = searchText.trim();
    
    if (!categoryName) {
      return;
    }

    // 2. Ao clicar nessa opção, abra um pequeno Modal (ou use window.prompt por simplicidade inicial) pedindo a 'Descrição' da categoria
    const description = window.prompt(
      `Criar nova categoria: "${categoryName}"\n\nDigite a descrição da categoria:`
    );

    // Se o usuário cancelar, não faz nada
    if (description === null) {
      return;
    }

    // Se não digitou descrição, pede novamente
    if (!description || !description.trim()) {
      alert('A descrição é obrigatória para criar uma categoria.');
      return;
    }

    try {
      // 3. Faça o POST /categories com os dados
      const categoryData = {
        name: categoryName,
        description: description.trim(),
      };

      const response = await createCategory(categoryData);
      const newCategory = response.data;

      // 4. Se der sucesso, auto-selecione essa nova categoria imediatamente e feche a lista
      handleSelectCategory(newCategory);
    } catch (err) {
      console.error('Erro ao criar categoria:', err);
      
      let errorMessage = 'Erro ao criar categoria. Tente novamente.';
      if (err.response?.data) {
        errorMessage = typeof err.response.data === 'string' 
          ? err.response.data 
          : err.response.data.message || errorMessage;
      }
      
      alert(errorMessage);
    }
  };

  // Verifica se deve mostrar a opção "Criar nova categoria"
  const shouldShowCreateOption = () => {
    if (!searchText.trim()) return false;
    if (isLoading) return false;
    if (selectedCategory && selectedCategory.name === searchText.trim()) return false;
    
    // Verifica se o texto digitado não corresponde a nenhuma categoria existente
    const exactMatch = suggestions.some(
      cat => cat.name.toLowerCase() === searchText.trim().toLowerCase()
    );
    
    return !exactMatch;
  };

  return (
    <div className="relative" ref={wrapperRef}>
      {/* 1. Deve ser um input de texto onde o usuário pode digitar o nome da categoria */}
      <input
        type="text"
        value={searchText}
        onChange={handleInputChange}
        onFocus={() => {
          // Mostra sugestões ao focar se houver texto ou sugestões
          if (searchText.trim() || suggestions.length > 0) {
            setShowSuggestions(true);
          }
        }}
        placeholder="Digite o nome da categoria"
        required={required}
        className={`block w-full px-5 py-3 border ${
          error ? 'border-red-300' : 'border-slate-200'
        } placeholder-gray-500 text-gray-900 rounded-full focus:outline-none focus:border-brandPurple focus:ring-1 focus:ring-brandPurple sm:text-sm transition`}
      />
      
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}

      {/* 3. Exiba os resultados em uma lista flutuante abaixo do input */}
      {showSuggestions && searchText.trim().length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-3xl shadow-2xl shadow-brandPurple/30 max-h-60 overflow-auto">
          {isLoading && (
            <div className="px-4 py-2 text-sm text-gray-500 text-center">
              Buscando...
            </div>
          )}

          {!isLoading && suggestions.length > 0 && (
            <>
              {suggestions.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleSelectCategory(category)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-900 hover:bg-purple-50 focus:bg-purple-50 focus:outline-none transition-colors"
                >
                  <div className="font-medium">{category.name}</div>
                  {category.description && (
                    <div className="text-xs text-gray-500 mt-0.5">
                      {category.description}
                    </div>
                  )}
                </button>
              ))}
            </>
          )}

          {/* 1. Se o usuário digitar algo que não existe na busca, exiba uma opção na lista: 'Criar nova categoria: {texto}' */}
          {!isLoading && shouldShowCreateOption() && (
            <button
              type="button"
              onClick={handleCreateNew}
              className="w-full text-left px-4 py-2 text-sm text-brandPurple hover:bg-purple-50 focus:bg-purple-50 focus:outline-none transition-colors border-t border-gray-200 font-medium"
            >
              <div className="flex items-center">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Criar nova categoria: "{searchText.trim()}"
              </div>
            </button>
          )}

          {!isLoading && suggestions.length === 0 && !shouldShowCreateOption() && (
            <div className="px-4 py-2 text-sm text-gray-500 text-center">
              Nenhuma categoria encontrada
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CategorySelector;

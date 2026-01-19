/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brandYellow: '#FCD34D', // Amarelo vibrante do logo
        brandYellowDark: '#FBBF24', // Amarelo mais escuro
        brandPurple: '#6B21A8', // Roxo escuro do logo
        brandPurpleDark: '#581C87', // Roxo mais escuro para hover
        brandPurpleLight: '#9333EA', // Roxo mais claro para gradientes
        brandBeige: '#F5F5F0', // Bege/off-white do fundo do logo
        brandBeigeLight: '#FAFAF5', // Bege mais claro
        // Cores de status usando a paleta
        brandSuccess: '#10B981', // Verde suave (mantido para sucesso)
        brandError: '#EF4444', // Vermelho suave (mantido para erros)
        brandWarning: '#F59E0B', // Laranja/amarelo para avisos
        brandInfo: '#9333EA', // Roxo claro para informações
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #6B21A8 0%, #9333EA 100%)',
        'gradient-brand-reverse': 'linear-gradient(135deg, #FCD34D 0%, #FBBF24 100%)',
        'gradient-background': 'linear-gradient(135deg, #FAFAF5 0%, #F5F5F0 50%, #FAFAF5 100%)',
      },
    },
  },
  plugins: [],
}

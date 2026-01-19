import React from 'react';

function Logo({ className = "h-10 w-auto" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 50"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="purpleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6B21A8" />
          <stop offset="100%" stopColor="#9333EA" />
        </linearGradient>
        <linearGradient id="yellowGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
        <filter id="shadow">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.3" />
        </filter>
      </defs>
      
      {/* Outer Purple Arc - Parte superior */}
      <path
        d="M 25 12 Q 40 5, 65 7 Q 90 5, 115 7 Q 140 5, 155 12"
        stroke="url(#purpleGradient)"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        filter="url(#shadow)"
      />
      
      {/* Outer Purple Arc - Parte inferior */}
      <path
        d="M 25 38 Q 40 45, 65 43 Q 90 45, 115 43 Q 140 45, 155 38"
        stroke="url(#purpleGradient)"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        filter="url(#shadow)"
      />
      
      {/* Inner Ribbon - Parte roxa (superior esquerda) */}
      <path
        d="M 20 16 Q 35 10, 60 14 Q 85 18, 110 14 Q 135 10, 150 16"
        stroke="#6B21A8"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        opacity="0.8"
      />
      
      {/* Inner Ribbon - Parte amarela (inferior direita) */}
      <path
        d="M 20 34 Q 35 40, 60 36 Q 85 32, 110 36 Q 135 40, 150 34"
        stroke="url(#yellowGradient)"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        filter="url(#shadow)"
      />
      
      {/* Texto SOCIALMELI */}
      <text
        x="100"
        y="30"
        fontFamily="Arial, sans-serif"
        fontSize="14"
        fontWeight="bold"
        fill="#6B21A8"
        textAnchor="middle"
        letterSpacing="1.5"
      >
        SOCIALMELI
      </text>
      
      {/* Ponto do 'i' */}
      <circle cx="190" cy="18" r="2" fill="#6B21A8" />
    </svg>
  );
}

export default Logo;

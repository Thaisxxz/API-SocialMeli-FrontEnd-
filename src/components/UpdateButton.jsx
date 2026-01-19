import React from 'react';

function UpdateButton({ onClick, disabled = false, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-md hover:shadow-lg transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      title="Atualizar"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="beigeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5E6D3" />
            <stop offset="50%" stopColor="#E8D5C4" />
            <stop offset="100%" stopColor="#D4C4B0" />
          </linearGradient>
        </defs>
        
        {/* Círculo externo - parte bege (2/3) */}
        <circle
          cx="12"
          cy="12"
          r="10"
          fill="none"
          stroke="url(#beigeGradient)"
          strokeWidth="3"
          strokeDasharray="20.94 10.47"
          strokeDashoffset="0"
          transform="rotate(-90 12 12)"
        />
        
        {/* Círculo externo - parte roxa (1/3) */}
        <circle
          cx="12"
          cy="12"
          r="10"
          fill="none"
          stroke="#6B21A8"
          strokeWidth="3"
          strokeDasharray="10.47 20.94"
          strokeDashoffset="20.94"
          transform="rotate(-90 12 12)"
        />
      </svg>
    </button>
  );
}

export default UpdateButton;

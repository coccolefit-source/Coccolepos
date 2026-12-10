import React from 'react';

export const PoweredByBadge: React.FC = () => {
  return (
    <div
      className="fixed bottom-7 right-4 z-40 sm:bottom-8 sm:right-5 pointer-events-auto"
      style={{ isolation: 'isolate' }}
    >
      <div
        className="group flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B111E] hover:bg-[#070B14] text-white shadow-xl shadow-black/35 border border-[#243044] transition-all duration-200 cursor-default select-none hover:scale-[1.02]"
        title="By EPrime"
      >
        <span className="text-[13px] leading-none text-white/95 font-normal tracking-normal whitespace-nowrap">
          By
        </span>

        {/* Marca estilizada "E" + "Prime" */}
        <div className="flex items-center gap-1 leading-none whitespace-nowrap">
          <svg
            className="w-[15px] h-[15px] shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Parte blanca de la E (tallo izquierdo + barra superior + barra media) */}
            <path
              d="M4.5 2.5C3.12 2.5 2 3.62 2 5V16.8H7.2V14.2H14.2C15.58 14.2 16.7 13.08 16.7 11.7C16.7 10.32 15.58 9.2 14.2 9.2H7.2V7.4H11.8C13.18 7.4 14.3 6.28 14.3 4.9C14.3 3.52 13.18 2.5 11.8 2.5H4.5Z"
              fill="#FFFFFF"
            />
            {/* Base inferior celeste vibrante */}
            <path
              d="M2 16.6H19.4C20.84 16.6 22 17.76 22 19.2C22 20.64 20.84 21.8 19.4 21.8H4.6C3.16 21.8 2 20.64 2 19.2V16.6Z"
              fill="#00B2FF"
            />
          </svg>
          <span className="text-[13.5px] font-extrabold text-white tracking-tight">
            Prime
          </span>
        </div>
      </div>
    </div>
  );
};

export default PoweredByBadge;

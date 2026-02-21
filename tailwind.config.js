/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#102329",
        mist: "#eff2eb",
        card: "rgba(255,255,255,0.74)",
        income: "#1f9f74",
        expense: "#f26134",
        sun: "#f8bf4e",
      },
      boxShadow: {
        glass: "0 18px 50px rgba(17, 39, 44, 0.16)",
      },
      borderRadius: {
        xl2: "1.4rem",
      },
      keyframes: {
        drift: {
          "0%": { transform: "translate3d(0, 0, 0) rotate(0deg)" },
          "100%": { transform: "translate3d(26px, -18px, 0) rotate(7deg)" },
        },
        reveal: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        popIn: {
          "0%": { opacity: "0", transform: "translateY(8px) scale(0.98)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
      },
      animation: {
        drift: "drift 14s ease-in-out infinite alternate",
        reveal: "reveal 520ms cubic-bezier(0.16, 1, 0.3, 1) both",
        popIn: "popIn 360ms ease both",
      },
    },
  },
  plugins: [],
};

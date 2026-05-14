/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        navy: "#0F2D5C",
        "navy-light": "#1a3d6e",
        primary: "#1D4ED8",
        "primary-dark": "#1540b0",
        teal: "#14B8A6",
        success: "#10B981",
      },
    },
  },
  plugins: [],
};

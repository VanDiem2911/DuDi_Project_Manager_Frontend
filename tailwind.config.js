/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      boxShadow: {
        soft: "0 8px 22px rgba(15, 23, 42, 0.05)",
        modal: "0 24px 60px rgba(15, 23, 42, 0.24)"
      }
    }
  },
  plugins: []
};

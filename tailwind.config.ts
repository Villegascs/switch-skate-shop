import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: "#1D5E9A",
          blueDark: "#134370",
          blueCard: "#2C689E",
          mint: "#2CE59B",
          mintHover: "#20C985",
          dark: "#181F26",
          border: "#E8ECF1",
        },
      },
      fontFamily: {
        display: ["var(--font-unbounded)", "sans-serif"],
        sans: ["var(--font-plus-jakarta)", "sans-serif"],
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        marquee: "marquee 26s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;

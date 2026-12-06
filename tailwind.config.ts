import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/content/**/*.{mdx,md}",
    "./src/games/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: ["class"],
  theme: {
  	extend: {
		keyframes: {
			'blink-open': {
				'0%, 95%': { opacity: '1' },
				'95.01%, 100%': {opacity: '0'}
			  },
			  'blink-closed': {
				'0%, 95%': { opacity: '0' },
				'95.01%, 100%': {opacity: '1'}
			  }
		},
  		colors: {
			background: "var(--background)",
			foreground: "var(--foreground)",
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			ascii: {
  				desk: 'rgb(var(--ascii-desk) / <alpha-value>)',
  				device: 'rgb(var(--ascii-device) / <alpha-value>)',
  				window: 'rgb(var(--ascii-window) / <alpha-value>)',
  				mat: 'rgb(var(--ascii-mat) / <alpha-value>)',
  				label: 'rgb(var(--ascii-label) / <alpha-value>)',
  				power: 'rgb(var(--ascii-power) / <alpha-value>)',
  				live: 'rgb(var(--ascii-live) / <alpha-value>)',
  				'live-strong': 'rgb(var(--ascii-live-strong) / <alpha-value>)',
  				warn: 'rgb(var(--ascii-warn) / <alpha-value>)',
  				placeholder: 'rgb(var(--ascii-placeholder) / <alpha-value>)'
  			},
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			}
  		},
  		// borderRadius: {
  		// 	lg: 'var(--radius)',
  		// 	md: 'calc(var(--radius) - 2px)',
  		// 	sm: 'calc(var(--radius) - 4px)'
  		// }
  	},
  	fontFamily: {
  		'roboto-mono': [
  			'var(--font-roboto-mono)',
  			'monospace'
  		]
  	}
  },
  plugins: [
    typography,
      require("tailwindcss-animate")
],
} satisfies Config;

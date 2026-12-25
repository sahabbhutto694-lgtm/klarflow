export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    fontFamily: {
      sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
    },
    colors: {
      cobalt: '#2563EB', emerald2: '#059669', amber2: '#D97706',
      canvas: '#F7F8FA', ink: '#111318', ink2: '#5F6672', hairline: '#E6E8EC',
      obsidian: '#0B0D12', surface: '#121620', elevated: '#181D2A',
    },
  } },
}

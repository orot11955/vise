import { HashRouter } from 'react-router-dom';
import { AppRouter } from './router/AppRouter';
import { ThemeProvider } from 'styled-components';
import { appTheme } from './styles/theme';
import { GlobalStyle } from './styles/global';

function App() {
  return (
    <HashRouter>
      <ThemeProvider theme={appTheme}>
        <GlobalStyle />
        <AppRouter />
      </ThemeProvider>
    </HashRouter>
  );
}

export default App;
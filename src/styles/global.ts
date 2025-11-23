import { createGlobalStyle } from "styled-components";

export const GlobalStyle = createGlobalStyle`
  body {
    margin: 0;
    padding: 0;
    background: ${({ theme }) => theme.colors.bg};
    color: ${({ theme }) => theme.colors.text};
    font-family: NanumEB, -apple-system, BlinkMacSystemFont, "Inter", sans-serif;
  }

  * {
    box-sizing: border-box;
  }

  @font-face {
  font-family: 'NanumEB';
  font-style: normal;
  font-weight: 400;
  src: url('/font/NanumSquareRoundEB.woff') format('woff');
}
`;
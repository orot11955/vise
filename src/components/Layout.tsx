import { Outlet } from "react-router-dom";
import styled from "styled-components";
import { MenuBar } from "./MenuBar";
import logoY from "../assets/logo_y.png";

export function MainLayout() {
  return (
    <Wrapper>
      <MenuBar />
      <Content>
        <Outlet />
      </Content>
      <Footer>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Logo src={logoY}
            alt="vise logo" />
          <span>© 2025 orot. All rights reserved.</span>
        </div>
      </Footer>
    </Wrapper>
  );
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;

  height: 100%;
  width: 700px;
  margin: 0 auto;

  box-sizing: border-box;

  background: ${({ theme }) => theme.colors.bg};
  color: ${({ theme }) => theme.colors.text};
`;

const Content = styled.main`
  flex: 1;
  width: 100%;
  padding: 12px 5px;
`;

const Footer = styled.footer`
  display: flex;
  justify-content: center;

  padding: 14px 0;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.colors.textDim};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  margin-top: 12px;
`;

const Logo = styled.img`
  width: 25px;
  padding: 0 0 5px 0;
  margin: 0 5px;
`;
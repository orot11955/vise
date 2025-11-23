import styled from "styled-components";
import { NavLink } from "react-router-dom";
import logo from "../assets/logo.png";

export function MenuBar() {
  return (
    <HeaderItem>
      <div>
        <Logo src={logo}
          alt="vise logo" />
      </div>

      <NavWrapper>
        <NavItem to="/" end>
          대시보드
        </NavItem>
        <NavItem to="/projects">프로젝트</NavItem>
        <NavItem to="/records">유틸</NavItem>
        {/* <NavItem to="/settings">설정</NavItem> */}
      </NavWrapper>
    </HeaderItem>
  );
}

const NavItem = styled(NavLink)`
  padding: 6px 14px;
  margin: 0 1px;
  border-radius: ${({ theme }) => theme.radius.md};
  text-decoration: none;
  font-size: 15.5px;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textDim};
  transition: 0.2s;
  display: flex;
  align-items: center;

  &:hover {
    background-color: ${({ theme }) => theme.colors.border};
    color: ${({ theme }) => theme.colors.text};
  }

  &.active {
    background-color: ${({ theme }) => theme.colors.accent};
    color: #000;
    font-weight: 600;
  }
`;

const HeaderItem = styled.header`
  background: ${({ theme }) => theme.colors.surface};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  width: 100%;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: space-between;

  padding: 10px 20px;
  position: sticky;
  top: 0;
  z-index: 50;
`;

const Logo = styled.img`
  width: 50px;
  padding: 10px 0;
`;

const NavWrapper = styled.nav`
  display: flex;
  gap: 6px;
`;
import React from "react";
import styled from "styled-components";
import { useNavigate } from "react-router-dom";

export function SetupCompletePage() {
  const navigate = useNavigate();

  return (
    <Wrapper>
      <Card>
        <Title>설치가 완료되었습니다 🎉</Title>
        <Text>
          Docker + Colima 환경 구성이 정상적으로 완료되었어요.
          <br />
          이제 애플리케이션을 사용할 준비가 되었습니다.
        </Text>

        <PrimaryButton onClick={() => navigate("/")}>계속하기</PrimaryButton>
      </Card>
    </Wrapper>
  );
}

const Wrapper = styled.div`
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.bg};

  display: flex;
  align-items: center;
  justify-content: center;
`;

const Card = styled.div`
  width: 480px;
  padding: 32px;

  border-radius: ${({ theme }) => theme.radius.xl};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};

  box-shadow: ${({ theme }) => theme.shadow.card};
  text-align: center;
`;

const Title = styled.h1`
  font-size: 24px;
  font-weight: ${({ theme }) => theme.font.weight.bold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 12px;
`;

const Text = styled.p`
  font-size: ${({ theme }) => theme.font.size.base};
  line-height: 1.6;
  margin-bottom: 24px;
  color: ${({ theme }) => theme.colors.textDim};
`;

const PrimaryButton = styled.button`
  padding: 12px 16px;
  width: 100%;

  border-radius: ${({ theme }) => theme.radius.md};
  border: 1px solid ${({ theme }) => theme.colors.accent};
  background: ${({ theme }) => theme.colors.accent};

  color: #000;
  font-size: ${({ theme }) => theme.font.size.md};
  font-weight: ${({ theme }) => theme.font.weight.bold};
  cursor: pointer;

  transition: 0.2s;

  &:hover {
    background: ${({ theme }) => theme.colors.accentHover};
  }
`;
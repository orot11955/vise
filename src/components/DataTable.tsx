import React from "react";
import styled from "styled-components";

export type ColumnDef<T> = {
  key: keyof T;
  header: string;
  width?: string | number;
  render?: (row: T) => React.ReactNode;
};

export interface DataTableProps<T> {
  title: string;
  columns: ColumnDef<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
}

export function DataTable<T extends object>({
  title,
  columns,
  rows,
  rowKey,
}: DataTableProps<T>) {
  return (
    <Wrapper>
      <Title>{title}</Title>
      <TableContainer>
        <TableEl>
          <Thead>
            <tr>
              {columns.map((col) => (
                <Th key={String(col.key)} width={col.width}>
                  {col.header}
                </Th>
              ))}
            </tr>
          </Thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <EmptyRow colSpan={columns.length}>데이터 없음</EmptyRow>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <Tr key={rowKey(row, idx)}>
                  {columns.map((col) => (
                    <Td key={String(col.key)}>
                      {col.render ? col.render(row) : String(row[col.key])}
                    </Td>
                  ))}
                </Tr>
              ))
            )}
          </tbody>
        </TableEl>
      </TableContainer>
    </Wrapper>
  );
}

const Wrapper = styled.div`
  margin-top: 0;
`;

const Title = styled.h3`
  margin-bottom: 8px;
  font-size: ${({ theme }) => theme.font.size.md};
  font-weight: ${({ theme }) => theme.font.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const TableContainer = styled.div`
  width: 100%;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.sm};
  overflow: visible;
  background: ${({ theme }) => theme.colors.surface};
  box-shadow: ${({ theme }) => theme.shadow.card};
`;

const TableEl = styled.table`
  border-collapse: collapse;
  width: 100%;
  font-size: ${({ theme }) => theme.font.size.base};
  table-layout: auto;
  color: ${({ theme }) => theme.colors.text};
`;

const Thead = styled.thead`
  background: rgba(255, 255, 255, 0.02);
`;

const Th = styled.th<{ width?: string | number }>`
  text-align: center;
  padding: 6px 8px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  color: ${({ theme }) => theme.colors.textDim};
  white-space: nowrap;

  ${({ width }) =>
    width ? `width: ${typeof width === "number" ? width + "px" : width};` : ""}
`;

const Tr = styled.tr`
  text-align: center;

  &:hover {
    background: rgba(255, 255, 255, 0.04);
  }
`;

const Td = styled.td`
  padding: 6px 8px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  max-width: 240px;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: visible;
`;

const EmptyRow = styled.td`
  padding: 8px 10px;
  color: ${({ theme }) => theme.colors.textDim};
  text-align: left;
`;

export const NameCell = styled.span`
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
`;
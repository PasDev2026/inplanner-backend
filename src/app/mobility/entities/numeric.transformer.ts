import { ValueTransformer } from 'typeorm';

/**
 * PostgreSQL devuelve las columnas numeric como string.
 * Este transformador las expone como number en la aplicación.
 */
export const numericTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) =>
    value === null || value === undefined ? null : Number(value),
};

-- The Role enum gained CLIENT in schema.prisma without a migration.
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'CLIENT';

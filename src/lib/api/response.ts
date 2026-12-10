import "server-only";

import { NextResponse } from "next/server";

import type {
  ApiSuccess,
  ApiError,
} from "@/types/api";

export function successResponse<T>(
  data: T,
  message = "Request successful.",
  status = 200
) {
  const response: ApiSuccess<T> = {
    success: true,
    message,
    data,
  };

  return NextResponse.json(response, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export function errorResponse(
  message: string,
  status = 500,
  code?: string
) {
  const response: ApiError = {
    success: false,
    message,
    code,
  };

  return NextResponse.json(response, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export function unauthorizedResponse() {
  return errorResponse(
    "Authentication required.",
    401,
    "UNAUTHORIZED"
  );
}

export function forbiddenResponse() {
  return errorResponse(
    "You do not have permission.",
    403,
    "FORBIDDEN"
  );
}

export function notFoundResponse() {
  return errorResponse(
    "Requested resource not found.",
    404,
    "NOT_FOUND"
  );
}

export function internalErrorResponse() {
  return errorResponse(
    "An unexpected server error occurred.",
    500,
    "INTERNAL_SERVER_ERROR"
  );
}
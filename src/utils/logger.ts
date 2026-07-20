/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface ErrorLogEntry {
  id: string;
  timestamp: string;
  errorMessage: string;
  componentName: string;
  stack?: string;
  userId?: string;
  username?: string;
}

/**
 * Safely decodes a JWT token payload to extract user info.
 */
function decodeTokenPayload(token: string | null): { id: string; username: string } | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payloadBase64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const decodedStr = window.atob(payloadBase64);
    // Use decodeURIComponent to support Persian/UTF-8 characters if any
    const utf8Str = decodeURIComponent(
      Array.prototype.map.call(decodedStr, (c) => {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join('')
    );
    return JSON.parse(utf8Str);
  } catch (e) {
    console.error('Failed to decode token payload:', e);
    return null;
  }
}

/**
 * Logs a client-side error to both the backend activity log and local history.
 */
export async function logClientError(error: any, componentName: string = 'System') {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  const timestamp = new Date().toISOString();
  
  const token = localStorage.getItem('finance_token');
  const userInfo = decodeTokenPayload(token);
  
  const logEntry: ErrorLogEntry = {
    id: `err-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp,
    errorMessage,
    componentName,
    stack,
    userId: userInfo?.id,
    username: userInfo?.username,
  };

  // 1. Log to browser console
  console.error(`[Client Error Log] [${componentName}]`, error);

  // 2. Save in localStorage for auditing history
  try {
    const existingLogsStr = localStorage.getItem('finance_client_errors') || '[]';
    const logs: ErrorLogEntry[] = JSON.parse(existingLogsStr);
    logs.unshift(logEntry);
    // Keep last 100 logs to prevent storage bloat
    localStorage.setItem('finance_client_errors', JSON.stringify(logs.slice(0, 100)));
  } catch (e) {
    console.warn('Failed to save log to localStorage:', e);
  }

  // 3. Send to backend error logging API
  try {
    await fetch('/api/logs/client-error', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        errorMessage,
        componentName,
        username: userInfo?.username,
        userId: userInfo?.id,
      }),
    });
  } catch (e) {
    console.warn('Failed to send error log to server:', e);
  }
}

/**
 * Retrieves the client-side error history.
 */
export function getClientErrors(): ErrorLogEntry[] {
  try {
    return JSON.parse(localStorage.getItem('finance_client_errors') || '[]');
  } catch {
    return [];
  }
}

/**
 * Clears the error history.
 */
export function clearClientErrors() {
  localStorage.removeItem('finance_client_errors');
}

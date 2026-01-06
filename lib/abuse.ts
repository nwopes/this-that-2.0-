import crypto from 'crypto';
import { NextRequest } from 'next/server';

/**
 * Extract client IP from request headers
 * Works with both local development and hosted environments
 */
export function getClientIP(request: NextRequest): string {
  // Check various headers that might contain the IP
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const ip = request.ip;

  // Return the first forwarded IP, or real IP, or request IP
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  if (realIP) {
    return realIP;
  }
  if (ip) {
    return ip;
  }

  // Fallback for local development
  return '127.0.0.1';
}

/**
 * Extract user agent from request headers
 */
export function getUserAgent(request: NextRequest): string {
  return request.headers.get('user-agent') || 'unknown';
}

/**
 * Generates a unique hash for a voter based on IP, Browser, and the specific Poll.
 */
export function generateVoterHash(ip: string, userAgent: string, pollId: string): string {
  return crypto
    .createHash('sha256')
    .update(`${ip}-${userAgent}-${pollId}`)
    .digest('hex');
}

/**
 * Check rate limit: max 10 votes per hour per voter
 * Returns true if vote is allowed, false if rate limited
 */
export function isWithinRateLimit(lastVoteTimestamps: string[]): boolean {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentVotes = lastVoteTimestamps.filter(
    (timestamp) => new Date(timestamp) > oneHourAgo
  );
  return recentVotes.length < 10;
}
import { Injectable } from '@angular/core';
import { AuthenticationDetails, CognitoUser, CognitoUserPool } from 'amazon-cognito-identity-js';
import { config } from './config';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private pendingUser: CognitoUser | null = null;

  private pool(): CognitoUserPool {
    if (config.userPoolId.startsWith('YOUR_') || config.userPoolClientId.startsWith('YOUR_')) throw new Error('Admin access is not configured yet.');
    return new CognitoUserPool({ UserPoolId: config.userPoolId, ClientId: config.userPoolClientId });
  }

  signIn(email: string, password: string): Promise<'signed-in' | 'new-password'> {
    return new Promise((resolve, reject) => {
      const user = new CognitoUser({ Username: email.trim(), Pool: this.pool() });
      user.authenticateUser(new AuthenticationDetails({ Username: email.trim(), Password: password }), {
        onSuccess: () => resolve('signed-in'),
        onFailure: (error) => reject(new Error(error.message || 'Sign in failed.')),
        newPasswordRequired: () => { this.pendingUser = user; resolve('new-password'); },
  });
    });
  }

  setPassword(password: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.pendingUser) return reject(new Error('Please sign in again.'));
      this.pendingUser.completeNewPasswordChallenge(password, {}, {
        onSuccess: () => { this.pendingUser = null; resolve(); },
        onFailure: (error) => reject(new Error(error.message || 'Could not change password.')),
      });
    });
  }

  token(): Promise<string | null> {
    return new Promise((resolve) => {
      let user: CognitoUser | null;
      try { user = this.pool().getCurrentUser(); } catch { return resolve(null); }
      if (!user) return resolve(null);
      user.getSession((error: Error | null, session: { isValid(): boolean; getAccessToken(): { getJwtToken(): string } } | null) => {
        resolve(!error && session?.isValid() ? session.getAccessToken().getJwtToken() : null);
      });
    });
  }

  signOut(): void {
    try { this.pool().getCurrentUser()?.signOut(); } catch { return; }
    this.pendingUser = null;
  }
}
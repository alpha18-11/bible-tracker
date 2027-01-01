import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import AuthShell from '@/components/AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, Mail, CheckCircle } from 'lucide-react';
import { z } from 'zod';

const emailSchema = z.string().email('Please enter a valid email address');

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const validatedEmail = emailSchema.parse(email.trim());
      
      const { error } = await resetPassword(validatedEmail);

      if (error) {
        throw error;
      }

      setIsEmailSent(true);
      toast({
        title: 'Reset email sent!',
        description: 'Check your inbox for password reset instructions.',
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: 'Invalid email',
          description: error.errors[0].message,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Something went wrong',
          description: (error as Error).message,
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell>
        {/* Back Link */}
        <Link 
          to="/auth" 
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to sign in
        </Link>

        {!isEmailSent ? (
          <>
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl mb-2">
                Reset your password
              </h1>
              <p className="text-muted-foreground text-sm">
                Enter your email and we'll send you a link to choose a new one.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-foreground">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 bg-card text-base"
                  autoFocus
                />
              </div>
              
              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold"
                disabled={isLoading || !email.trim()}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Sending...
                  </>
                ) : (
                  'Send reset link'
                )}
              </Button>
            </form>
          </>
        ) : (
          /* Success State */
          <div className="">
            <h1 className="text-3xl mb-3">
              Check your email
            </h1>
            <p className="text-muted-foreground mb-6">
              We've sent a password reset link to
              <br />
              <span className="text-foreground font-medium">{email}</span>
            </p>
            <p className="text-sm text-muted-foreground mb-8">
              Didn't receive the email? Check your spam folder or{' '}
              <button 
                onClick={() => setIsEmailSent(false)}
                className="text-primary hover:underline"
              >
                try again
              </button>
            </p>
            <Link to="/auth">
              <Button variant="outline" className="w-full h-12 border-border/50">
                Back to sign in
              </Button>
            </Link>
          </div>
        )}

        {/* Footer */}
        <p className="text-xs text-muted-foreground mt-8">
          Remember your password?{' '}
          <Link to="/auth" className="text-primary hover:underline">
            Sign in
          </Link>
        </p>
    </AuthShell>
  );
}

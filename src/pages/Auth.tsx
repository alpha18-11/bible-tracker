import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import AuthShell from '@/components/AuthShell';
import WelcomeStory from '@/components/WelcomeStory';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { z } from 'zod';

const signUpSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  phone: z.string()
    .min(10, 'Phone number must be at least 10 digits')
    .max(20, 'Phone number is too long')
    .regex(/^[\d\s+\-()]+$/, 'Please enter a valid phone number'),
  address: z.string().trim().max(300, 'Address must be 300 characters or fewer'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

const signInSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function Auth() {
  const navigate = useNavigate();
  const { user, signIn, signUp, isLoading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [tab, setTab] = useState('signin');
  
  // Sign Up form state
  const [signUpData, setSignUpData] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: '',
  });
  
  // Sign In form state
  const [signInData, setSignInData] = useState({
    email: '',
    password: '',
  });

  useEffect(() => {
    if (user && !authLoading) {
      navigate('/');
    }
  }, [user, authLoading, navigate]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const validated = signUpSchema.parse(signUpData);
      
      const { error } = await signUp(
        validated.email,
        validated.password,
        validated.fullName,
        validated.phone,
        validated.address
      );

      if (error) {
        if (error.message.includes('already registered')) {
          toast({
            title: 'Account exists',
            description: 'This email is already registered. Please sign in instead.',
            variant: 'destructive',
          });
        } else {
          throw error;
        }
        return;
      }

      toast({
        title: 'Account created',
        description: 'You can start reading as soon as an admin approves you.',
      });
      
      navigate('/');
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: 'Check your details',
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

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const validated = signInSchema.parse(signInData);
      
      const { error } = await signIn(validated.email, validated.password);

      if (error) {
        toast({
          title: 'Sign in failed',
          description: 'Invalid email or password',
          variant: 'destructive',
        });
        return;
      }

      navigate('/');
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: 'Check your details',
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

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center ">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <AuthShell
      story={
        <WelcomeStory
          onJoin={() => {
            setTab("signup");
            window.scrollTo({ top: 0 });
            setTimeout(() => document.getElementById("signup-name")?.focus(), 50);
          }}
        />
      }
    >
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="mb-8 grid h-12 w-full grid-cols-2">
            <TabsTrigger 
              value="signin" 
              className="h-10 text-base"
            >
              Sign in
            </TabsTrigger>
            <TabsTrigger 
              value="signup" 
              className="h-10 text-base"
            >
              Create account
            </TabsTrigger>
          </TabsList>
          
          {/* Sign In Tab */}
          <TabsContent value="signin">
            <form onSubmit={handleSignIn} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="signin-email" >Email</Label>
                <Input
                  id="signin-email"
                  autoComplete="email"
                  type="email"
                  value={signInData.email}
                  onChange={(e) => setSignInData({ ...signInData, email: e.target.value })}
                  required
                  className="h-12 bg-card text-base"
                />
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="signin-password" >Password</Label>
                  <Link 
                    to="/forgot-password" 
                    className="text-sm font-medium text-primary underline underline-offset-4"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="signin-password"
                  autoComplete="current-password"
                  type="password"
                                    value={signInData.password}
                  onChange={(e) => setSignInData({ ...signInData, password: e.target.value })}
                  required
                  className="h-12 bg-card text-base"
                />
              </div>
              
              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold mt-2"
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Sign in
              </Button>
            </form>
          </TabsContent>
          
          {/* Sign Up Tab */}
          <TabsContent value="signup">
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signup-name" >Full name</Label>
                <Input
                  id="signup-name"
                  autoComplete="name"
                  type="text"
                  value={signUpData.fullName}
                  onChange={(e) => setSignUpData({ ...signUpData, fullName: e.target.value })}
                  required
                  className="h-12 bg-card text-base"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="signup-email" >Email</Label>
                <Input
                  id="signup-email"
                  autoComplete="email"
                  type="email"
                  value={signUpData.email}
                  onChange={(e) => setSignUpData({ ...signUpData, email: e.target.value })}
                  required
                  className="h-12 bg-card text-base"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="signup-phone">Phone number</Label>
                <Input
                  id="signup-phone"
                  autoComplete="tel"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={signUpData.phone}
                  onChange={(e) => setSignUpData({ ...signUpData, phone: e.target.value })}
                  required
                  className="h-12 bg-card text-base"
                />
                <p className="text-sm text-muted-foreground">
                  So the church can reach you about the reading plan.
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="signup-address">Address (optional)</Label>
                <Textarea
                  id="signup-address"
                  autoComplete="street-address"
                  rows={3}
                  value={signUpData.address}
                  onChange={(e) => setSignUpData({ ...signUpData, address: e.target.value })}
                  className="resize-none bg-card text-base md:text-base"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="signup-password">Password (at least 6 characters)</Label>
                <Input
                  id="signup-password"
                  autoComplete="new-password"
                  type="password"
                                    value={signUpData.password}
                  onChange={(e) => setSignUpData({ ...signUpData, password: e.target.value })}
                  required
                  className="h-12 bg-card text-base"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="signup-confirm" >Confirm password</Label>
                <Input
                  id="signup-confirm"
                  autoComplete="new-password"
                  type="password"
                                    value={signUpData.confirmPassword}
                  onChange={(e) => setSignUpData({ ...signUpData, confirmPassword: e.target.value })}
                  required
                  className="h-12 bg-card text-base"
                />
              </div>
              
              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold mt-2"
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Create account
              </Button>
              
              <p className="text-sm text-muted-foreground pt-1">
                A church admin approves each new account before you can start.
              </p>
            </form>
          </TabsContent>
        </Tabs>
    </AuthShell>
  );
}

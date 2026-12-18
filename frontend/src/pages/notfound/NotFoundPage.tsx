import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Compass, Home, Search } from 'lucide-react';
import { Button, EmptyState } from '@/components';

export const NotFoundPage: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <div className="max-w-2xl mx-auto py-8">
      <EmptyState
        icon={<Compass className="h-5 w-5" aria-hidden="true" />}
        title="Page not found"
        description={`There is no page at ${pathname}. Check the address, or go back to the home page.`}
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/">
              <Button leftIcon={<Home className="h-4 w-4" />}>Home</Button>
            </Link>
            <Link to="/search">
              <Button variant="secondary" leftIcon={<Search className="h-4 w-4" />}>
                Research
              </Button>
            </Link>
          </div>
        }
      />
    </div>
  );
};

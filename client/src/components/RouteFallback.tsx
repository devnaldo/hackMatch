import React from 'react';

const RouteFallback: React.FC = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="skeleton h-7 w-48" />
      <div className="mt-3 skeleton h-4 w-72" />
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="card p-5">
            <div className="skeleton h-4 w-20" />
            <div className="mt-4 skeleton h-5 w-3/4" />
            <div className="mt-2 skeleton h-3 w-full" />
            <div className="mt-2 skeleton h-3 w-5/6" />
            <div className="mt-5 skeleton h-8 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default RouteFallback;

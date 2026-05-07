'use client';

import React, { useEffect, useState } from 'react';
import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

const SwaggerPage = () => {
  const [spec, setSpec] = useState(null);

  useEffect(() => {
    async function fetchSwaggerSpec() {
      const res = await fetch('/api/swagger');
      const data = await res.json();
      setSpec(data);
    }
    fetchSwaggerSpec();
  }, []);

  if (!spec) {
    return <div>Loading Swagger UI...</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>API Documentation</h1>
      <SwaggerUI spec={spec} />
    </div>
  );
};

export default SwaggerPage;

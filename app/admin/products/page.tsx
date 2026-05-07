'use client';

import { useState, useEffect } from 'react';

// Helper function to assign colors to product forms (can be customized)
const getFormColor = (form: string = '') => {
  if (!form) return 'bg-gray-100 text-gray-800'; // Safety check
  switch (form.toLowerCase()) {
    case 'tablet':
      return 'bg-blue-100 text-blue-800';
    case 'capsule':
      return 'bg-green-100 text-green-800';
    case 'syrup':
      return 'bg-purple-100 text-purple-800';
    case 'injection':
        return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

interface Product {
  Product_id: number;
  Name: string;
  Description: string;
  Unit_price: number;
  Manufacturer: string;
  Strength: string;
  Form: string;
  Reorder_level: number;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddProductModal, setShowAddProductModal] = useState(false);

  // Search & Filtering State
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [productsPerPage] = useState(10); 

  // State for Add Product Form
  const [addProductFormData, setAddProductFormData] = useState<Omit<Product, 'Product_id'>>({
    Name: '',
    Description: '',
    Manufacturer: '',
    Strength: '',
    Form: '',
    Unit_price: 0,
    Reorder_level: 0,
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  // FIXED: Safe Effect for live search (Prevents 'toLowerCase' crashes)
  useEffect(() => {
    if (!products || !Array.isArray(products)) {
        setFilteredProducts([]);
        return;
    }

    const query = (searchQuery || '').toLowerCase();

    const result = products.filter(product => {
        // Safe access: fallback to empty string if field is null/undefined
        const name = (product.Name || '').toLowerCase();
        const mfr = (product.Manufacturer || '').toLowerCase();
        const form = (product.Form || '').toLowerCase();

        return name.includes(query) || mfr.includes(query) || form.includes(query);
    });
    
    setFilteredProducts(result);
    setCurrentPage(1); // Reset to the first page on new search
  }, [searchQuery, products]);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/products');
      if (!res.ok) throw new Error('Failed to fetch products');
      const data = await res.json();
      
      // Safety check to ensure API returned an array
      if (Array.isArray(data)) {
        setProducts(data);
      } else {
        setProducts([]);
        console.error("API returned invalid data format", data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddProductChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const isNumericField = name === 'Unit_price' || name === 'Reorder_level';
    setAddProductFormData(prev => ({
        ...prev,
        [name]: isNumericField ? (value === '' ? '' : parseFloat(value)) : value
    }));
  };

  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addProductFormData.Name.trim() || addProductFormData.Unit_price <= 0) {
      setError('Product name and a valid unit price are required.');
      return;
    }
    setError('');

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addProductFormData),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to add product');
      }

      setAddProductFormData({ Name: '', Description: '', Manufacturer: '', Strength: '', Form: '', Unit_price: 0, Reorder_level: 0 });
      setShowAddProductModal(false);
      fetchProducts(); // Refresh the list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred while adding product.');
    }
  };
  
  const handleEditProductChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!editingProduct) return;
    const { name, value } = e.target;
    const isNumericField = name === 'Unit_price' || name === 'Reorder_level';
    setEditingProduct(prev => prev ? {
        ...prev,
        [name]: isNumericField ? (value === '' ? '' : parseFloat(value)) : value
    } : null);
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setError('');

    try {
      const res = await fetch('/api/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingProduct),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to update product');
      }

      setEditingProduct(null);
      fetchProducts(); // Refresh the list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred while saving product.');
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    setError('');

    try {
      const res = await fetch(`/api/products?id=${productId}`, { method: 'DELETE' });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to delete product');
      }
      fetchProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred while deleting product.');
    }
  };

  // Pagination Logic
  const indexOfLastProduct = currentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const currentProducts = filteredProducts.slice(indexOfFirstProduct, indexOfLastProduct);
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const goToNextPage = () => setCurrentPage(prev => (prev < totalPages ? prev + 1 : prev));
  const goToPreviousPage = () => setCurrentPage(prev => (prev > 1 ? prev - 1 : prev));
  
  // Dynamic stats (Safety check added)
  const totalManufacturers = new Set(products.map(p => p.Manufacturer || 'Unknown')).size;

  if (isLoading) return <p>Loading products...</p>;

  return (
    <div className="text-gray-800">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Products</h1>
          <p className="text-gray-500">Add, edit, and manage inventory products</p>
        </div>
        <button
          onClick={() => setShowAddProductModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow hover:bg-blue-700 transition flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
          Add New Product
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Total Products</p>
            <p className="text-2xl font-bold">{products.length}</p>
          </div>
          <div className="bg-blue-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm">Manufacturers</p>
            <p className="text-2xl font-bold">{totalManufacturers}</p>
          </div>
          <div className="bg-purple-100 p-3 rounded-full">
            <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
          </div>
        </div>
      </div>
      
      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full sm:w-1/3">
            <input 
                type="text" 
                placeholder="Search by name, manufacturer, or form..." 
                className="w-full pl-10 pr-4 py-2 border rounded-lg"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddProductModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
          <div className="relative p-8 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <h2 className="text-2xl font-bold mb-4">Add New Product</h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}
            <form onSubmit={handleAddProductSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="Name" className="block text-sm font-medium text-gray-700">Product Name</label>
                  <input id="Name" name="Name" value={addProductFormData.Name} onChange={handleAddProductChange} placeholder="Product Name" required className="mt-1 p-2 w-full border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="Manufacturer" className="block text-sm font-medium text-gray-700">Manufacturer</label>
                  <input id="Manufacturer" name="Manufacturer" value={addProductFormData.Manufacturer} onChange={handleAddProductChange} placeholder="Manufacturer" className="mt-1 p-2 w-full border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="Strength" className="block text-sm font-medium text-gray-700">Strength</label>
                  <input id="Strength" name="Strength" value={addProductFormData.Strength} onChange={handleAddProductChange} placeholder="e.g., 500mg" className="mt-1 p-2 w-full border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="Form" className="block text-sm font-medium text-gray-700">Form</label>
                  <input id="Form" name="Form" value={addProductFormData.Form} onChange={handleAddProductChange} placeholder="e.g., Tablet" className="mt-1 p-2 w-full border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="Unit_price" className="block text-sm font-medium text-gray-700">Unit Price</label>
                  <input id="Unit_price" type="number" name="Unit_price" value={addProductFormData.Unit_price || ''} onChange={handleAddProductChange} placeholder="Unit Price" required min="0" step="0.01" className="mt-1 p-2 w-full border rounded-md text-black" />
                </div>
                <div>
                  <label htmlFor="Reorder_level" className="block text-sm font-medium text-gray-700">Reorder Level</label>
                  <input id="Reorder_level" type="number" name="Reorder_level" value={addProductFormData.Reorder_level || ''} onChange={handleAddProductChange} placeholder="Reorder Level" min="0" className="mt-1 p-2 w-full border rounded-md text-black" />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="Description" className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea id="Description" name="Description" value={addProductFormData.Description} onChange={handleAddProductChange} placeholder="Description" rows={3} className="mt-1 p-2 w-full border rounded-md text-black"></textarea>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddProductModal(false)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Add Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm overflow-y-auto h-full w-full flex justify-center items-center z-50">
            <div className="relative p-8 border w-full max-w-2xl shadow-lg rounded-md bg-white">
                <h2 className="text-2xl font-bold mb-4">Edit Product</h2>
                {error && <p className="text-red-500 mb-4">{error}</p>}
                <form onSubmit={handleUpdateProduct} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                           <label htmlFor="editName" className="block text-sm font-medium text-gray-700">Product Name</label>
                           <input id="editName" name="Name" value={editingProduct.Name} onChange={handleEditProductChange} placeholder="Product Name" required className="mt-1 p-2 w-full border rounded-md text-black"/>
                        </div>
                        <div>
                            <label htmlFor="editManufacturer" className="block text-sm font-medium text-gray-700">Manufacturer</label>
                            <input id="editManufacturer" name="Manufacturer" value={editingProduct.Manufacturer} onChange={handleEditProductChange} placeholder="Manufacturer" className="mt-1 p-2 w-full border rounded-md text-black"/>
                        </div>
                        <div>
                            <label htmlFor="editStrength" className="block text-sm font-medium text-gray-700">Strength</label>
                            <input id="editStrength" name="Strength" value={editingProduct.Strength} onChange={handleEditProductChange} placeholder="Strength" className="mt-1 p-2 w-full border rounded-md text-black"/>
                        </div>
                        <div>
                            <label htmlFor="editForm" className="block text-sm font-medium text-gray-700">Form</label>
                            <input id="editForm" name="Form" value={editingProduct.Form} onChange={handleEditProductChange} placeholder="Form" className="mt-1 p-2 w-full border rounded-md text-black"/>
                        </div>
                        <div>
                            <label htmlFor="editUnitPrice" className="block text-sm font-medium text-gray-700">Unit Price</label>
                            <input id="editUnitPrice" type="number" name="Unit_price" value={editingProduct.Unit_price} onChange={handleEditProductChange} placeholder="Unit Price" required min="0" step="0.01" className="mt-1 p-2 w-full border rounded-md text-black"/>
                        </div>
                        <div>
                            <label htmlFor="editReorderLevel" className="block text-sm font-medium text-gray-700">Reorder Level</label>
                            <input id="editReorderLevel" type="number" name="Reorder_level" value={editingProduct.Reorder_level} onChange={handleEditProductChange} placeholder="Reorder Level" min="0" className="mt-1 p-2 w-full border rounded-md text-black"/>
                        </div>
                        <div className="md:col-span-2">
                           <label htmlFor="editDescription" className="block text-sm font-medium text-gray-700">Description</label>
                           <textarea id="editDescription" name="Description" value={editingProduct.Description} onChange={handleEditProductChange} placeholder="Description" rows={3} className="mt-1 p-2 w-full border rounded-md text-black"></textarea>
                        </div>
                    </div>
                    <div className="flex justify-end gap-4 mt-6">
                        <button type="button" onClick={() => setEditingProduct(null)} className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Products Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
         <table className="w-full text-sm text-left text-gray-600">
          <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
            <tr>
              <th scope="col" className="px-6 py-3">Name</th>
              <th scope="col" className="px-6 py-3">Manufacturer</th>
              <th scope="col" className="px-6 py-3">Form</th>
              <th scope="col" className="px-6 py-3">Strength</th>
              <th scope="col" className="px-6 py-3">Unit Price</th>
              <th scope="col" className="px-6 py-3">Reorder Level</th>
              <th scope="col" className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {currentProducts.length > 0 ? (
                currentProducts.map((product) => (
                <tr key={product.Product_id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{product.Name}</td>
                    <td className="px-6 py-4">{product.Manufacturer}</td>
                    <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getFormColor(product.Form)}`}>
                            {product.Form || '-'}
                        </span>
                    </td>
                    <td className="px-6 py-4">{product.Strength}</td>
                    <td className="px-6 py-4">₹{typeof product.Unit_price === 'number' ? product.Unit_price.toFixed(2) : '0.00'}</td>
                    <td className="px-6 py-4">{product.Reorder_level}</td>
                    <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setEditingProduct({ ...product })} className="text-gray-500 hover:text-yellow-600">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                            </button>
                            <button onClick={() => handleDeleteProduct(product.Product_id)} className="text-gray-500 hover:text-red-600">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                            </button>
                        </div>
                    </td>
                </tr>
                ))
            ) : (
                <tr>
                    <td colSpan={7} className="text-center py-10 text-gray-500">
                        No products found.
                    </td>
                </tr>
            )}
          </tbody>
        </table>
        
        {/* Pagination Controls */}
        <div className="flex justify-between items-center p-4">
            <span className="text-sm text-gray-700">
                Showing <span className="font-semibold">{filteredProducts.length > 0 ? indexOfFirstProduct + 1 : 0}</span> to <span className="font-semibold">{Math.min(indexOfLastProduct, filteredProducts.length)}</span> of <span className="font-semibold">{filteredProducts.length}</span> products
            </span>
            {totalPages > 0 && (
                <div className="flex items-center gap-2">
                    <button 
                    onClick={goToPreviousPage} 
                    disabled={currentPage === 1}
                    className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (
                        <button 
                        key={number} 
                        onClick={() => paginate(number)}
                        className={`w-10 h-10 flex items-center justify-center font-semibold rounded-lg border ${currentPage === number ? 'text-white bg-blue-600 border-blue-600' : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-100'}`}>
                            {number}
                        </button>
                    ))}
                    <button 
                    onClick={goToNextPage}
                    disabled={currentPage === totalPages}
                    className="w-10 h-10 flex items-center justify-center text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                    </button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}
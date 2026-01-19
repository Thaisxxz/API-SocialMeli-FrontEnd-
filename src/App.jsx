import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Timeline from './pages/Timeline'
import ProductList from './pages/ProductList'
import ProductForm from './pages/ProductForm'
import EditProduct from './pages/EditProduct'
import ProfileSelection from './pages/ProfileSelection'
import SellersList from './pages/SellersList'
import MinhasCompras from './pages/MinhasCompras'
import MeusProdutos from './pages/MeusProdutos'
import MeusPosts from './pages/MeusPosts'
import CreatePost from './pages/CreatePost'
import SellerDashboard from './pages/seller/SellerDashboard'
import ProductFormSeller from './pages/seller/ProductForm'
import CreatePostSeller from './pages/seller/CreatePost'
import EditProductSeller from './pages/seller/EditProduct'
import EditPost from './pages/seller/EditPost'
import AdminDashboard from './pages/admin/AdminDashboard'
import MeuPerfil from './pages/MeuPerfil'
import SellerPosts from './pages/SellerPosts'
import './App.css'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="cadastro" element={<Register />} />
        <Route path="selecao-perfil" element={<ProfileSelection />} />
        <Route path="timeline" element={<Timeline />} />
        <Route path="vendedores" element={<SellersList />} />
        <Route path="minhas-compras" element={<MinhasCompras />} />
        <Route path="produtos" element={<ProductList />} />
        <Route path="produtos/novo" element={<ProductForm />} />
        <Route path="produtos/editar/:id" element={<EditProduct />} />
        <Route path="meus-produtos" element={<MeusProdutos />} />
        <Route path="meus-posts" element={<MeusPosts />} />
        <Route path="posts/novo" element={<CreatePost />} />
        <Route path="painel-vendedor" element={<SellerDashboard />} />
        <Route path="painel-vendedor/produtos/novo" element={<ProductFormSeller />} />
        <Route path="painel-vendedor/produtos/editar/:id" element={<EditProductSeller />} />
        <Route path="painel-vendedor/posts/novo" element={<CreatePostSeller />} />
        <Route path="painel-vendedor/posts/editar/:id" element={<EditPost />} />
        <Route path="admin/dashboard" element={<AdminDashboard />} />
        <Route path="meu-perfil" element={<MeuPerfil />} />
        <Route path="vendedor/:sellerProfileId/posts" element={<SellerPosts />} />
      </Route>
    </Routes>
  )
}

export default App

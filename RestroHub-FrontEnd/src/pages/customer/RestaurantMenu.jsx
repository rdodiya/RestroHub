import React from 'react';
import { SiteProvider, useSiteData } from '@context/SiteContext.jsx';
import { CustomerOrderProvider } from '@context/CustomerOrderContext.jsx';

// Components
import Loader from '@components/customer/Loader.jsx';
import Navigation from '@components/customer/Navigation.jsx';
import HeroSection from '@components/customer/HeroSection.jsx';
import AboutSection from '@components/customer/AboutSection.jsx';
import MenuSection from '@components/customer/MenuSection.jsx';
import GallerySection from '@components/customer/GallerySection.jsx';
// import ReservationsSection from '@components/customer/ReservationsSection.jsx'; // Table reservation disabled in this version
import ContactSection from '@components/customer/ContactSection.jsx';
import Footer from '@components/customer/Footer.jsx';
import ServiceFAB from '@components/customer/ServiceFAB.jsx';
import TableBanner from '@components/customer/TableBanner.jsx';
import CustomerOrderDrawer from '@components/customer/CustomerOrderDrawer.jsx';

// ============================================
// MAIN APP COMPONENT
// ============================================

const AppContent = () => {
    const { loading, error } = useSiteData();

    // Show loader while fetching data
    if (loading) {
        return <Loader message="Loading experience..." />;
    }

    // Show error state (optional - currently falls back to default data)
    if (error) {
        console.warn('Using fallback data due to API error:', error);
    }

    return (
        <div className="app">
            <TableBanner />
            <Navigation />
            <main>
                <HeroSection />
                <AboutSection />
                <MenuSection />
                <GallerySection />
                <ServiceFAB />
                {/* Table reservation disabled in this version - hidden from customer */}
                {/* <ReservationsSection /> */}
                <ContactSection />
            </main>
            <Footer />
            <CustomerOrderDrawer />
        </div>
    );
};

// App wrapper with context provider
const App = () => {
    return (
        <CustomerOrderProvider>
            <SiteProvider>
                <AppContent />
            </SiteProvider>
        </CustomerOrderProvider>
    );
};

export default App;
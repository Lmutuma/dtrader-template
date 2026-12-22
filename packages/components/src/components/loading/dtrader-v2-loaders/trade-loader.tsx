import React from 'react';

const TradeLoader = () => {
    return (
        <div className='sf-branded-loader' data-testid='dt_trade_loader'>
            <div className='sf-branded-loader__spinner' />
            <div className='sf-branded-loader__text'>Loading trading terminal...</div>
            <div className='sf-branded-loader__subtext'>Phil Trading Hub</div>
        </div>
    );
};

export default TradeLoader;

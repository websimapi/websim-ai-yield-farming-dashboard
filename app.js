class YieldFarmingBot {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.userAddress = null;
        this.opportunities = [];
        this.aiInsights = [];
        this.apyChart = null;
        this.protocolChart = null;
        
        this.init();
    }

    async init() {
        this.setupEventListeners();
        this.initializeCharts();
        await this.loadInitialData();
    }

    setupEventListeners() {
        document.getElementById('connectWallet').addEventListener('click', () => this.connectWallet());
        document.getElementById('refreshData').addEventListener('click', () => this.refreshData());
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelTransaction').addEventListener('click', () => this.closeModal());
        document.getElementById('confirmTransaction').addEventListener('click', () => this.executeTransaction());
    }

    async connectWallet() {
        try {
            if (typeof window.ethereum !== 'undefined') {
                this.provider = new ethers.providers.Web3Provider(window.ethereum);
                await window.ethereum.request({ method: 'eth_requestAccounts' });
                this.signer = this.provider.getSigner();
                this.userAddress = await this.signer.getAddress();
                
                this.updateWalletUI();
                await this.refreshData();
            } else {
                alert('Please install MetaMask to use this application!');
            }
        } catch (error) {
            console.error('Error connecting wallet:', error);
            alert('Failed to connect wallet. Please try again.');
        }
    }

    async updateWalletUI() {
        const connectBtn = document.getElementById('connectWallet');
        const walletInfo = document.getElementById('walletInfo');
        const walletAddress = document.getElementById('walletAddress');
        const walletBalance = document.getElementById('walletBalance');

        if (this.userAddress) {
            connectBtn.classList.add('hidden');
            walletInfo.classList.remove('hidden');
            
            const shortAddress = `${this.userAddress.slice(0, 6)}...${this.userAddress.slice(-4)}`;
            walletAddress.textContent = shortAddress;
            
            const balance = await this.provider.getBalance(this.userAddress);
            const ethBalance = parseFloat(ethers.utils.formatEther(balance)).toFixed(4);
            walletBalance.textContent = `${ethBalance} ETH`;
        }
    }

    async loadInitialData() {
        await this.fetchYieldOpportunities();
        this.updateCharts();
    }

    async refreshData() {
        this.showLoading();
        await this.fetchYieldOpportunities();
        await this.analyzeOpportunitiesWithAI();
        this.hideLoading();
        this.updateUI();
        this.updateCharts();
    }

    showLoading() {
        document.getElementById('loadingSpinner').classList.remove('hidden');
        document.getElementById('opportunitiesList').classList.add('hidden');
    }

    hideLoading() {
        document.getElementById('loadingSpinner').classList.add('hidden');
        document.getElementById('opportunitiesList').classList.remove('hidden');
    }

    async fetchYieldOpportunities() {
        try {
            // Simulate fetching from DeFi APIs
            const mockOpportunities = [
                {
                    protocol: 'Aave',
                    token: 'USDC',
                    apy: 4.25,
                    tvl: 1250000000,
                    risk: 'Low',
                    chain: 'Ethereum',
                    type: 'Lending',
                    icon: '🏦'
                },
                {
                    protocol: 'Yearn',
                    token: 'WETH',
                    apy: 6.80,
                    tvl: 890000000,
                    risk: 'Medium',
                    chain: 'Ethereum',
                    type: 'Vault',
                    icon: '🏛️'
                },
                {
                    protocol: 'Convex',
                    token: 'CRV',
                    apy: 12.45,
                    tvl: 450000000,
                    risk: 'High',
                    chain: 'Ethereum',
                    type: 'Staking',
                    icon: '🚀'
                },
                {
                    protocol: 'Beefy',
                    token: 'MATIC',
                    apy: 8.90,
                    tvl: 320000000,
                    risk: 'Medium',
                    chain: 'Polygon',
                    type: 'Vault',
                    icon: '🐄'
                },
                {
                    protocol: 'Pancakeswap',
                    token: 'CAKE',
                    apy: 15.60,
                    tvl: 180000000,
                    risk: 'High',
                    chain: 'BSC',
                    type: 'Farming',
                    icon: '🥞'
                }
            ];

            this.opportunities = mockOpportunities;
        } catch (error) {
            console.error('Error fetching opportunities:', error);
        }
    }

    async analyzeOpportunitiesWithAI() {
        try {
            const opportunitiesData = this.opportunities.map(opp => ({
                protocol: opp.protocol,
                apy: opp.apy,
                tvl: opp.tvl,
                risk: opp.risk,
                chain: opp.chain,
                type: opp.type
            }));

            const completion = await websim.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: `You are a DeFi yield farming analyst. Analyze yield opportunities and provide:
                        1. AI risk/reward score (0-100)
                        2. Brief recommendation
                        3. Key insights
                        
                        Respond with JSON in this format:
                        {
                            "opportunities": [
                                {
                                    "protocol": "string",
                                    "aiScore": number,
                                    "recommendation": "string",
                                    "reasoning": "string"
                                }
                            ],
                            "insights": [
                                {
                                    "title": "string",
                                    "content": "string"
                                }
                            ]
                        }`
                    },
                    {
                        role: "user",
                        content: `Analyze these yield farming opportunities: ${JSON.stringify(opportunitiesData)}`
                    }
                ],
                json: true
            });

            const aiAnalysis = JSON.parse(completion.content);
            
            // Merge AI analysis with opportunities
            this.opportunities = this.opportunities.map(opp => {
                const aiData = aiAnalysis.opportunities.find(ai => ai.protocol === opp.protocol);
                return {
                    ...opp,
                    aiScore: aiData?.aiScore || 50,
                    recommendation: aiData?.recommendation || 'No recommendation available',
                    reasoning: aiData?.reasoning || 'No analysis available'
                };
            });

            this.aiInsights = aiAnalysis.insights || [];
            
            // Sort by AI score
            this.opportunities.sort((a, b) => b.aiScore - a.aiScore);
            
        } catch (error) {
            console.error('Error analyzing with AI:', error);
            // Fallback to simple scoring
            this.opportunities = this.opportunities.map(opp => ({
                ...opp,
                aiScore: Math.floor(Math.random() * 40) + 60, // Random score 60-100
                recommendation: 'AI analysis unavailable',
                reasoning: 'Using fallback scoring'
            }));
        }
    }

    updateUI() {
        this.updateStats();
        this.updateOpportunitiesList();
        this.updateAIInsights();
    }

    updateStats() {
        const totalValue = this.opportunities.reduce((sum, opp) => sum + (opp.tvl / 1000000), 0);
        const bestApy = Math.max(...this.opportunities.map(opp => opp.apy));
        const dailyYield = (totalValue * bestApy / 365 / 100).toFixed(2);
        
        document.getElementById('totalValue').textContent = `$${totalValue.toFixed(2)}M`;
        document.getElementById('dailyYield').textContent = `$${dailyYield}`;
        document.getElementById('bestApy').textContent = `${bestApy}%`;
        document.getElementById('aiRecommendations').textContent = this.opportunities.length;
    }

    updateOpportunitiesList() {
        const container = document.getElementById('opportunitiesList');
        container.innerHTML = '';

        this.opportunities.forEach(opp => {
            const oppElement = document.createElement('div');
            oppElement.className = 'opportunity';
            oppElement.innerHTML = `
                <div class="opportunity-header">
                    <div class="protocol-name">
                        <span class="icon">${opp.icon}</span>
                        ${opp.protocol}
                    </div>
                    <div class="apy-badge">${opp.apy}% APY</div>
                </div>
                <div class="opportunity-details">
                    <div class="detail-item">
                        <div class="detail-label">Token</div>
                        <div class="detail-value">${opp.token}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">TVL</div>
                        <div class="detail-value">$${(opp.tvl / 1000000).toFixed(0)}M</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Risk</div>
                        <div class="detail-value">${opp.risk}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Chain</div>
                        <div class="detail-value">${opp.chain}</div>
                    </div>
                </div>
                <div class="ai-score">
                    <div class="score-label">AI Score</div>
                    <div class="score-value">${opp.aiScore}/100</div>
                </div>
                <button class="action-btn" onclick="bot.showTransactionModal('${opp.protocol}', '${opp.token}', ${opp.apy})">
                    Invest in ${opp.protocol}
                </button>
            `;
            container.appendChild(oppElement);
        });
    }

    updateAIInsights() {
        const container = document.getElementById('aiInsights');
        container.innerHTML = '';

        if (this.aiInsights.length === 0) {
            container.innerHTML = '<div class="insight-placeholder"><p>AI insights will appear here after data refresh.</p></div>';
            return;
        }

        this.aiInsights.forEach(insight => {
            const insightElement = document.createElement('div');
            insightElement.className = 'insight';
            insightElement.innerHTML = `
                <div class="insight-title">${insight.title}</div>
                <div class="insight-content">${insight.content}</div>
            `;
            container.appendChild(insightElement);
        });
    }

    initializeCharts() {
        // APY Trends Chart
        const apyCtx = document.getElementById('apyChart').getContext('2d');
        this.apyChart = new Chart(apyCtx, {
            type: 'line',
            data: {
                labels: ['7d ago', '6d ago', '5d ago', '4d ago', '3d ago', '2d ago', 'Today'],
                datasets: [{
                    label: 'Average APY',
                    data: [8.2, 8.5, 9.1, 8.8, 9.3, 8.9, 9.2],
                    borderColor: '#4ecdc4',
                    backgroundColor: 'rgba(78, 205, 196, 0.1)',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#ffffff'
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            color: '#ffffff'
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    },
                    y: {
                        ticks: {
                            color: '#ffffff'
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    }
                }
            }
        });

        // Protocol Performance Chart
        const protocolCtx = document.getElementById('protocolChart').getContext('2d');
        this.protocolChart = new Chart(protocolCtx, {
            type: 'doughnut',
            data: {
                labels: ['Aave', 'Yearn', 'Convex', 'Beefy', 'PancakeSwap'],
                datasets: [{
                    data: [25, 20, 18, 15, 22],
                    backgroundColor: [
                        '#ff6b6b',
                        '#4ecdc4',
                        '#45b7d1',
                        '#f9ca24',
                        '#f0932b'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#ffffff',
                            padding: 20
                        }
                    }
                }
            }
        });
    }

    updateCharts() {
        if (this.opportunities.length > 0) {
            // Update protocol chart with real data
            const protocolData = this.opportunities.map(opp => opp.tvl / 1000000);
            const protocolLabels = this.opportunities.map(opp => opp.protocol);
            
            this.protocolChart.data.labels = protocolLabels;
            this.protocolChart.data.datasets[0].data = protocolData;
            this.protocolChart.update();
        }
    }

    showTransactionModal(protocol, token, apy) {
        if (!this.userAddress) {
            alert('Please connect your wallet first!');
            return;
        }

        const modal = document.getElementById('transactionModal');
        const details = document.getElementById('transactionDetails');
        
        details.innerHTML = `
            <div style="margin-bottom: 20px;">
                <h4>Investment Details</h4>
                <p><strong>Protocol:</strong> ${protocol}</p>
                <p><strong>Token:</strong> ${token}</p>
                <p><strong>APY:</strong> ${apy}%</p>
                <p><strong>Estimated Amount:</strong> 1000 ${token}</p>
            </div>
            <div style="background: rgba(255, 255, 255, 0.1); padding: 16px; border-radius: 8px;">
                <p><strong>⚠️ Important:</strong> This is a demo transaction. In a real application, you would interact with the actual protocol smart contracts.</p>
            </div>
        `;
        
        modal.classList.remove('hidden');
        this.currentTransaction = { protocol, token, apy };
    }

    closeModal() {
        document.getElementById('transactionModal').classList.add('hidden');
        this.currentTransaction = null;
    }

    async executeTransaction() {
        if (!this.currentTransaction) return;

        try {
            // In a real application, this would interact with the protocol's smart contracts
            alert(`Demo transaction initiated for ${this.currentTransaction.protocol}!\n\nIn a real application, this would:\n1. Approve token spending\n2. Call the protocol's deposit function\n3. Handle the transaction confirmation`);
            
            this.closeModal();
        } catch (error) {
            console.error('Transaction error:', error);
            alert('Transaction failed. Please try again.');
        }
    }
}

// Initialize the bot when the page loads
const bot = new YieldFarmingBot();


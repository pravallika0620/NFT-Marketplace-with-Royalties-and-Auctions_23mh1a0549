# Neo-Market NFT Marketplace

A decentralized NFT marketplace supporting fixed-price sales, English auctions, and EIP-2981 royalties. This project is fully containerized using Docker.

## 1. Quick Start

### Prerequisites
- Docker and Docker Compose installed.
- MetaMask browser extension.

### Launch the Environment
From the root directory, run the following command to start the blockchain node, deploy the contracts, and launch the frontend:
```bash
docker-compose up --build
Configure MetaMask
To interact with the marketplace, connect your MetaMask to the local Hardhat network:

RPC URL: http://localhost:8545

Chain ID: 31337 (or 1337)

Currency Symbol: ETH

Access the DApp
Once the containers are running, open your browser to:

URL: http://localhost:3001

2. Features Implemented
Smart Contract (Marketplace.sol)
ERC721 Safety: Implements IERC721Receiver to safely handle safeTransferFrom operations.

Royalty Support: Integration with IERC2981 to automatically calculate and distribute artist royalties during sales.

Security: Utilizes OpenZeppelin ReentrancyGuard and Ownable for state protection.

Flexible Sales: Supports both immediate Fixed Price purchases and Timed Auctions with automatic bidding refunds.

Frontend (Next.js)
Real-time Discovery: Scans the blockchain for active listings and auctions on load.

Wallet Integration: Connection with MetaMask using ethers.js.

Professional UI: High-contrast, dark-themed interface designed for clarity.

3. Project Structure
Plaintext
├── contracts/
│   └── Marketplace.sol      # Main smart contract
├── frontend/
│   └── pages/index.tsx      # Next.js Marketplace interface
├── scripts/
│   └── deploy.js            # Deployment and seeding script
├── docker-compose.yml       # Container orchestration
└── README.md                # Documentation
4. Verification Evidence
The marketplace has been verified with the following state:

Contract Address: 0x4ed7c70F96B99c776995fB64377f0d4aB3B0e1C1

Fixed Sale (NFT #1): Successfully listed and purchasable for 0.1 ETH.

Auction (NFT #2): Successfully initialized with a starting bid of 0.05 ETH.
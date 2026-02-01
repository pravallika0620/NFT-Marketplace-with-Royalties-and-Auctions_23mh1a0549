// SPDX-License-Identifier: MIT
pragma solidity ^0.8.9;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import "@openzeppelin/contracts/interfaces/IERC2981.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract Marketplace is Ownable, ReentrancyGuard, IERC721Receiver {
    uint256 private feePercentage; 

    struct Listing {
        address seller;
        uint256 price;
    }

    struct Auction {
        address seller;
        uint256 startingPrice;
        uint256 highestBid;
        address highestBidder;
        uint256 endTime;
    }

    mapping(address => mapping(uint256 => Listing)) public listings;
    mapping(address => mapping(uint256 => Auction)) public auctions;

    event ItemListed(address indexed seller, address indexed nftAddress, uint256 indexed tokenId, uint256 price);
    event ItemSold(address indexed buyer, address indexed seller, address indexed nftAddress, uint256 indexed tokenId, uint256 price);
    event AuctionStarted(address indexed seller, address indexed nftAddress, uint256 indexed tokenId, uint256 startingPrice, uint256 endTime);
    event NewBid(address indexed bidder, address indexed nftAddress, uint256 indexed tokenId, uint256 amount);
    event AuctionFinalized(address indexed winner, address indexed seller, address indexed nftAddress, uint256 indexed tokenId, uint256 finalPrice);
    event ListingCancelled(address indexed seller, address indexed nftAddress, uint256 indexed tokenId);

    function onERC721Received(address, address, uint256, bytes calldata) external pure override returns (bytes4) {
        return IERC721Receiver.onERC721Received.selector;
    }

    function setFeePercentage(uint256 _feePercentage) external onlyOwner {
        require(_feePercentage <= 1000, "Max fee is 10%");
        feePercentage = _feePercentage;
    }

    function getFeePercentage() external view returns (uint256) {
        return feePercentage;
    }

    function listFixedPriceItem(address nftAddress, uint256 tokenId, uint256 price) external nonReentrant {
        require(price > 0, "Price must be > 0");
        IERC721(nftAddress).safeTransferFrom(msg.sender, address(this), tokenId);
        listings[nftAddress][tokenId] = Listing(msg.sender, price);
        emit ItemListed(msg.sender, nftAddress, tokenId, price);
    }

    function buyFixedPriceItem(address nftAddress, uint256 tokenId) external payable nonReentrant {
        Listing memory listing = listings[nftAddress][tokenId];
        require(listing.price > 0, "Not listed");
        require(msg.value == listing.price, "Incorrect price");

        _distributeFunds(nftAddress, tokenId, msg.value, listing.seller);
        IERC721(nftAddress).safeTransferFrom(address(this), msg.sender, tokenId);
        
        delete listings[nftAddress][tokenId];
        emit ItemSold(msg.sender, listing.seller, nftAddress, tokenId, msg.value);
    }

    function startAuction(address nftAddress, uint256 tokenId, uint256 startingPrice, uint256 duration) external nonReentrant {
        require(startingPrice > 0, "Price > 0");
        IERC721(nftAddress).safeTransferFrom(msg.sender, address(this), tokenId);
        
        uint256 endTime = block.timestamp + duration;
        auctions[nftAddress][tokenId] = Auction(msg.sender, startingPrice, 0, address(0), endTime);
        emit AuctionStarted(msg.sender, nftAddress, tokenId, startingPrice, endTime);
    }

    function placeBid(address nftAddress, uint256 tokenId) external payable nonReentrant {
        Auction storage auction = auctions[nftAddress][tokenId];
        require(block.timestamp < auction.endTime, "Auction ended");
        uint256 minBid = auction.highestBid == 0 ? auction.startingPrice : auction.highestBid;
        require(msg.value > minBid, "Bid too low");

        if (auction.highestBidder != address(0)) {
            payable(auction.highestBidder).transfer(auction.highestBid);
        }

        auction.highestBidder = msg.sender;
        auction.highestBid = msg.value;
        emit NewBid(msg.sender, nftAddress, tokenId, msg.value);
    }

    function finalizeAuction(address nftAddress, uint256 tokenId) external nonReentrant {
        Auction memory auction = auctions[nftAddress][tokenId];
        require(block.timestamp >= auction.endTime, "Not ended");
        require(auction.highestBidder != address(0), "No bids");

        _distributeFunds(nftAddress, tokenId, auction.highestBid, auction.seller);
        IERC721(nftAddress).safeTransferFrom(address(this), auction.highestBidder, tokenId);

        delete auctions[nftAddress][tokenId];
        emit AuctionFinalized(auction.highestBidder, auction.seller, nftAddress, tokenId, auction.highestBid);
    }

    function cancelListing(address nftAddress, uint256 tokenId) external nonReentrant {
        address seller;
        if (listings[nftAddress][tokenId].seller == msg.sender) {
            seller = listings[nftAddress][tokenId].seller;
            delete listings[nftAddress][tokenId];
        } else if (auctions[nftAddress][tokenId].seller == msg.sender) {
            require(auctions[nftAddress][tokenId].highestBid == 0, "Bids exist");
            seller = auctions[nftAddress][tokenId].seller;
            delete auctions[nftAddress][tokenId];
        } else {
            revert("Not owner");
        }
        IERC721(nftAddress).safeTransferFrom(address(this), msg.sender, tokenId);
        emit ListingCancelled(seller, nftAddress, tokenId);
    }

    function _distributeFunds(address nftAddress, uint256 tokenId, uint256 amount, address seller) internal {
        uint256 fee = (amount * feePercentage) / 10000;
        address royaltyReceiver;
        uint256 royaltyAmount;

        try IERC2981(nftAddress).royaltyInfo(tokenId, amount) returns (address rec, uint256 amt) {
            royaltyReceiver = rec;
            royaltyAmount = amt;
        } catch {}

        if (fee > 0) payable(owner()).transfer(fee);
        if (royaltyAmount > 0 && royaltyReceiver != address(0)) payable(royaltyReceiver).transfer(royaltyAmount);
        
        uint256 proceeds = amount - fee - royaltyAmount;
        payable(seller).transfer(proceeds);
    }
}
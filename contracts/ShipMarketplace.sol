// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ShipMarketplace is Ownable {
    struct Listing {
        address seller;
        uint256 price; // in wei
        bool active;
    }

    IERC721 public immutable shipNFT;
    uint256 public feeBps = 250; // 2.5% fee (basis points)
    mapping(uint256 => Listing) public listings; // tokenId -> Listing

    event Listed(uint256 indexed tokenId, address indexed seller, uint256 price);
    event Sold(uint256 indexed tokenId, address indexed buyer, uint256 price);
    event Canceled(uint256 indexed tokenId);

    constructor(address shipNFTAddress) Ownable(msg.sender) {
        shipNFT = IERC721(shipNFTAddress);
    }

    function listShip(uint256 tokenId, uint256 price) external {
        require(price > 0, "Price must be > 0");
        require(shipNFT.ownerOf(tokenId) == msg.sender, "Not owner");

        // Transfer NFT to escrow
        shipNFT.transferFrom(msg.sender, address(this), tokenId);

        listings[tokenId] = Listing({
            seller: msg.sender,
            price: price,
            active: true
        });

        emit Listed(tokenId, msg.sender, price);
    }

    function cancelListing(uint256 tokenId) external {
        Listing storage listing = listings[tokenId];
        require(listing.active, "Not listed");
        require(listing.seller == msg.sender, "Not seller");

        listing.active = false;
        shipNFT.transferFrom(address(this), msg.sender, tokenId);

        emit Canceled(tokenId);
    }

    function buyShip(uint256 tokenId) external payable {
        Listing storage listing = listings[tokenId];
        require(listing.active, "Not listed");
        require(msg.value == listing.price, "Incorrect price");

        listing.active = false;

        // Calculate fee
        uint256 fee = (msg.value * feeBps) / 10000;
        uint256 sellerAmount = msg.value - fee;

        // Payout
        payable(owner()).transfer(fee);
        payable(listing.seller).transfer(sellerAmount);

        // Transfer NFT to buyer
        shipNFT.transferFrom(address(this), msg.sender, tokenId);

        emit Sold(tokenId, msg.sender, msg.value);
    }
}

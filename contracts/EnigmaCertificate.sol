// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract EnigmaCertificate is ERC721, ERC721URIStorage, Ownable {
    struct CertificateData {
        string studentName;
        string program;
        uint64 issuedAt;
        string verificationCode;
        address studentWallet;
        bool valid;
    }

    uint256 private _nextTokenId = 1;
    mapping(uint256 tokenId => CertificateData certificate) public certificates;
    mapping(string verificationCode => uint256 tokenId) private _tokenIdByCode;
    mapping(string verificationCode => bool exists) public codeExists;

    event CertificateIssued(
        uint256 indexed tokenId,
        address indexed studentWallet,
        string studentName,
        string verificationCode,
        uint64 issuedAt
    );
    event CertificateRevoked(uint256 indexed tokenId, string verificationCode);

    constructor() ERC721("Enigma Academy Certificate", "ENIGMA") Ownable(msg.sender) {}

    function issueCertificate(
        address studentWallet,
        string calldata studentName,
        string calldata program,
        string calldata verificationCode,
        string calldata metadataURI
    ) external onlyOwner returns (uint256 tokenId) {
        require(studentWallet != address(0), "Wallet i studentit nuk eshte valid");
        require(bytes(studentName).length > 0, "Emri mungon");
        require(bytes(program).length > 0, "Programi mungon");
        require(bytes(verificationCode).length > 0, "Kodi i verifikimit mungon");
        require(bytes(metadataURI).length > 0, "Token URI mungon");
        require(!codeExists[verificationCode], "Kodi i verifikimit ekziston tashme");

        tokenId = _nextTokenId++;
        uint64 issuedAt = uint64(block.timestamp);
        _mint(studentWallet, tokenId);
        _setTokenURI(tokenId, metadataURI);

        certificates[tokenId] = CertificateData({
            studentName: studentName,
            program: program,
            issuedAt: issuedAt,
            verificationCode: verificationCode,
            studentWallet: studentWallet,
            valid: true
        });
        _tokenIdByCode[verificationCode] = tokenId;
        codeExists[verificationCode] = true;

        emit CertificateIssued(tokenId, studentWallet, studentName, verificationCode, issuedAt);
    }

    function tokenIdForCode(string calldata verificationCode) external view returns (uint256) {
        require(codeExists[verificationCode], "Certifikata nuk u gjet");
        return _tokenIdByCode[verificationCode];
    }

    function revokeCertificate(uint256 tokenId) external onlyOwner {
        CertificateData storage certificate = certificates[tokenId];
        require(certificate.valid, "Certifikata eshte revokuar");
        certificate.valid = false;
        emit CertificateRevoked(tokenId, certificate.verificationCode);
    }

    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override(ERC721) returns (address) {
        address from = _ownerOf(tokenId);
        require(from == address(0) || to == address(0), "Enigma Academy: Certifikata eshte Soulbound");
        return super._update(to, tokenId, auth);
    }

    function tokenURI(
        uint256 tokenId
    ) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}

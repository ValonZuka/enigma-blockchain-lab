// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract EnigmaAcademyCertificate is ERC721, ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;

    struct CertData {
        string studentName;
        string program;
        string issueDate;
        string verificationCode;
        address studentWallet;
        bool valid;
    }

    mapping(uint256 => CertData) public certificates;
    mapping(string => uint256) public codeToTokenId;
    mapping(string => bool) public codeExists;

    event CertificateIssued(
        uint256 indexed tokenId,
        address indexed studentWallet,
        string studentName,
        string verificationCode
    );

    constructor()
        ERC721("Enigma Academy Certificate", "ENIGMA")
        Ownable(msg.sender)
    {}

    function issueCertificate(
        address studentWallet,
        string memory studentName,
        string memory program,
        string memory issueDate,
        string memory verificationCode,
        string memory uri
    ) public onlyOwner returns (uint256) {
        require(!codeExists[verificationCode], "Kodi i verifikimit ekziston tashme");

        uint256 tokenId = _nextTokenId++;
        _safeMint(studentWallet, tokenId);
        _setTokenURI(tokenId, uri);

        certificates[tokenId] = CertData({
            studentName: studentName,
            program: program,
            issueDate: issueDate,
            verificationCode: verificationCode,
            studentWallet: studentWallet,
            valid: true
        });

        codeToTokenId[verificationCode] = tokenId;
        codeExists[verificationCode] = true;

        emit CertificateIssued(tokenId, studentWallet, studentName, verificationCode);
        return tokenId;
    }

    function verifyByCode(string memory verificationCode) public view returns (CertData memory, uint256) {
        require(codeExists[verificationCode], "Certifikata nuk u gjet");
        uint256 tokenId = codeToTokenId[verificationCode];
        return (certificates[tokenId], tokenId);
    }

    function revokeCertificate(uint256 tokenId) public onlyOwner {
        certificates[tokenId].valid = false;
        _burn(tokenId);
    }

    // Soulbound: Ndalon transferimin e certifikates
    function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721)
        returns (address)
    {
        address from = _ownerOf(tokenId);
        require(from == address(0) || to == address(0), "Enigma Academy: Certifikata eshte Soulbound");
        return super._update(to, tokenId, auth);
    }

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}

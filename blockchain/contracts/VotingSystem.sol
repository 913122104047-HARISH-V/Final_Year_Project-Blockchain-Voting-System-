// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title VotingSystem
 * @dev Blockchain-based voting smart contract for Sepolia Testnet
 */
contract VotingSystem {
    address public admin;

    struct Candidate {
        uint256 id;
        string name;
        string party;
        uint256 constituencyId;
        uint256 voteCount;
        bool isActive;
    }

    struct Election {
        uint256 id;
        string title;
        uint256 stateId;
        uint256 startTime;
        uint256 endTime;
        bool isActive;
        bool resultDeclared;
        uint256 candidateCount;
    }

    // electionId => Election
    mapping(uint256 => Election) public elections;
    uint256 public electionCount;

    // electionId => candidateId => Candidate
    mapping(uint256 => mapping(uint256 => Candidate)) public candidates;

    // electionId => voter wallet => has voted
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    // electionId => voter wallet => candidateId they voted for
    mapping(uint256 => mapping(address => uint256)) public voterChoice;

    // Events
    event ElectionCreated(uint256 indexed electionId, string title, uint256 startTime, uint256 endTime);
    event CandidateAdded(uint256 indexed electionId, uint256 indexed candidateId, string name, string party);
    event VoteCast(uint256 indexed electionId, uint256 indexed candidateId, address indexed voter);
    event ElectionEnded(uint256 indexed electionId);
    event ResultDeclared(uint256 indexed electionId);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    modifier electionExists(uint256 _electionId) {
        require(_electionId > 0 && _electionId <= electionCount, "Election does not exist");
        _;
    }

    modifier electionActive(uint256 _electionId) {
        require(elections[_electionId].isActive, "Election is not active");
        require(block.timestamp >= elections[_electionId].startTime, "Election has not started");
        require(block.timestamp <= elections[_electionId].endTime, "Election has ended");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    /**
     * @dev Create a new election
     */
    function createElection(
        string memory _title,
        uint256 _stateId,
        uint256 _startTime,
        uint256 _endTime
    ) external onlyAdmin returns (uint256) {
        require(_startTime < _endTime, "Invalid time range");
        require(_endTime > block.timestamp, "End time must be in the future");

        electionCount++;
        elections[electionCount] = Election({
            id: electionCount,
            title: _title,
            stateId: _stateId,
            startTime: _startTime,
            endTime: _endTime,
            isActive: true,
            resultDeclared: false,
            candidateCount: 0
        });

        emit ElectionCreated(electionCount, _title, _startTime, _endTime);
        return electionCount;
    }

    /**
     * @dev Add a candidate to an election
     */
    function addCandidate(
        uint256 _electionId,
        string memory _name,
        string memory _party,
        uint256 _constituencyId
    ) external onlyAdmin electionExists(_electionId) returns (uint256) {
        require(elections[_electionId].isActive, "Election is not active");

        elections[_electionId].candidateCount++;
        uint256 candidateId = elections[_electionId].candidateCount;

        candidates[_electionId][candidateId] = Candidate({
            id: candidateId,
            name: _name,
            party: _party,
            constituencyId: _constituencyId,
            voteCount: 0,
            isActive: true
        });

        emit CandidateAdded(_electionId, candidateId, _name, _party);
        return candidateId;
    }

    /**
     * @dev Cast a vote
     */
    function castVote(
        uint256 _electionId,
        uint256 _candidateId
    ) external electionExists(_electionId) electionActive(_electionId) {
        require(!hasVoted[_electionId][msg.sender], "You have already voted");
        require(
            _candidateId > 0 && _candidateId <= elections[_electionId].candidateCount,
            "Invalid candidate"
        );
        require(candidates[_electionId][_candidateId].isActive, "Candidate is not active");

        hasVoted[_electionId][msg.sender] = true;
        voterChoice[_electionId][msg.sender] = _candidateId;
        candidates[_electionId][_candidateId].voteCount++;

        emit VoteCast(_electionId, _candidateId, msg.sender);
    }

    /**
     * @dev End an election (admin only)
     */
    function endElection(uint256 _electionId) external onlyAdmin electionExists(_electionId) {
        require(elections[_electionId].isActive, "Election already ended");
        elections[_electionId].isActive = false;
        elections[_electionId].endTime = block.timestamp;
        emit ElectionEnded(_electionId);
    }

    /**
     * @dev Declare results
     */
    function declareResult(uint256 _electionId) external onlyAdmin electionExists(_electionId) {
        require(!elections[_electionId].isActive, "Election must be ended first");
        require(!elections[_electionId].resultDeclared, "Result already declared");
        elections[_electionId].resultDeclared = true;
        emit ResultDeclared(_electionId);
    }

    /**
     * @dev Get candidate details
     */
    function getCandidate(
        uint256 _electionId,
        uint256 _candidateId
    ) external view electionExists(_electionId) returns (
        uint256 id,
        string memory name,
        string memory party,
        uint256 constituencyId,
        uint256 voteCount,
        bool isActive
    ) {
        Candidate memory c = candidates[_electionId][_candidateId];
        return (c.id, c.name, c.party, c.constituencyId, c.voteCount, c.isActive);
    }

    /**
     * @dev Get all candidates for an election
     */
    function getAllCandidates(uint256 _electionId) external view electionExists(_electionId)
        returns (uint256[] memory ids, string[] memory names, string[] memory parties,
                 uint256[] memory constituencies, uint256[] memory voteCounts)
    {
        uint256 count = elections[_electionId].candidateCount;
        ids = new uint256[](count);
        names = new string[](count);
        parties = new string[](count);
        constituencies = new uint256[](count);
        voteCounts = new uint256[](count);

        for (uint256 i = 1; i <= count; i++) {
            Candidate memory c = candidates[_electionId][i];
            ids[i-1] = c.id;
            names[i-1] = c.name;
            parties[i-1] = c.party;
            constituencies[i-1] = c.constituencyId;
            voteCounts[i-1] = c.voteCount;
        }
    }

    /**
     * @dev Check if a wallet has voted
     */
    function checkHasVoted(uint256 _electionId, address _voter) external view returns (bool) {
        return hasVoted[_electionId][_voter];
    }

    /**
     * @dev Get election details
     */
    function getElection(uint256 _electionId) external view electionExists(_electionId)
        returns (uint256 id, string memory title, uint256 stateId, uint256 startTime,
                 uint256 endTime, bool isActive, bool resultDeclared, uint256 candidateCount)
    {
        Election memory e = elections[_electionId];
        return (e.id, e.title, e.stateId, e.startTime, e.endTime, e.isActive, e.resultDeclared, e.candidateCount);
    }

    /**
     * @dev Transfer admin role
     */
    function transferAdmin(address _newAdmin) external onlyAdmin {
        require(_newAdmin != address(0), "Invalid address");
        admin = _newAdmin;
    }
}

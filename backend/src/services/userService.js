const sf = require('../salesforce/client');

class UserService {
  static async findByEmail(email) {
    const records = await sf.query(`SELECT Id, Email__c, PasswordHash__c, FirstName__c, LastName__c, Phone__c, MembershipTier__c FROM User__c WHERE Email__c = '${email}'`);
    return records[0] || null;
  }

  static async create(userData) {
    const fields = {
      Email__c: userData.email,
      PasswordHash__c: userData.passwordHash,
      FirstName__c: userData.firstName,
      LastName__c: userData.lastName,
      Phone__c: userData.phone,
      MembershipTier__c: userData.tier,
    };
    return await sf.create('User__c', fields);
  }
}

module.exports = UserService;
